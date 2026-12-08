import { and, desc, eq, getTableColumns, isNull, sql } from 'drizzle-orm';
import type { SummaryWeek, TransactionInput } from '@digital-bank/shared';
import { db } from '../db/client';
import { children, transactions } from '../db/schema';
import { HttpError } from '../http';
import { getFamily } from './familyService';

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

const signedAmount = sql`CASE WHEN ${transactions.type} = 'deposit' THEN ${transactions.amountCents} ELSE -${transactions.amountCents} END`;

export async function getBalance(executor: Executor, childId: string): Promise<number> {
  const [row] = await executor
    .select({ balance: sql<string>`COALESCE(SUM(${signedAmount}), 0)` })
    .from(transactions)
    .where(eq(transactions.childId, childId));

  return Number(row.balance);
}

export async function getFamilyBalances(familyId: string): Promise<Record<string, number>> {
  const rows = await db
    .select({
      childId: children.id,
      balance: sql<string>`COALESCE(SUM(${signedAmount}), 0)`,
    })
    .from(children)
    .leftJoin(transactions, eq(transactions.childId, children.id))
    .where(and(eq(children.familyId, familyId), isNull(children.archivedAt)))
    .groupBy(children.id);

  return Object.fromEntries(rows.map((row) => [row.childId, Number(row.balance)]));
}

export async function listFamilyTransactions(familyId: string, childId?: string, limit = 20) {
  return db
    .select(getTableColumns(transactions))
    .from(transactions)
    .innerJoin(children, eq(transactions.childId, children.id))
    .where(
      and(
        eq(children.familyId, familyId),
        isNull(children.archivedAt),
        childId ? eq(transactions.childId, childId) : undefined
      )
    )
    .orderBy(desc(transactions.createdAt))
    .limit(limit);
}

/**
 * Money in vs. money out per week (Monday start) for the last `weeks` weeks, oldest first.
 * Weeks with no activity are included as zeros so the chart has a steady x-axis.
 * `timeZone` is the viewer's IANA zone, so "this week" matches their calendar, not the server's.
 */
export async function getWeeklySummary(
  familyId: string,
  options: { childId?: string; weeks: number; timeZone: string }
): Promise<SummaryWeek[]> {
  const { childId, weeks, timeZone } = options;
  const result = await db.execute<{
    week_start: string;
    income: string;
    spending: string;
  }>(sql`
    SELECT
      to_char(w.week, 'YYYY-MM-DD') AS week_start,
      COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'deposit'), 0) AS income,
      COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'withdrawal'), 0) AS spending
    FROM generate_series(
      date_trunc('week', now() AT TIME ZONE ${timeZone}::text) - (${weeks - 1})::int * interval '1 week',
      date_trunc('week', now() AT TIME ZONE ${timeZone}::text),
      interval '1 week'
    ) AS w(week)
    LEFT JOIN (
      SELECT tx.type, tx.amount_cents, tx.created_at
      FROM ${transactions} tx
      JOIN ${children} c ON c.id = tx.child_id
      WHERE c.family_id = ${familyId}
        AND c.archived_at IS NULL
        ${childId ? sql`AND tx.child_id = ${childId}` : sql``}
    ) t ON date_trunc('week', t.created_at AT TIME ZONE ${timeZone}::text) = w.week
    GROUP BY w.week
    ORDER BY w.week
  `);

  return result.rows.map((row) => ({
    weekStart: row.week_start,
    incomeCents: Number(row.income),
    spendingCents: Number(row.spending),
  }));
}

export async function createTransaction(
  familyId: string,
  parentId: string,
  childId: string,
  input: TransactionInput
) {
  const family = await getFamily(familyId);

  return db.transaction(async (tx) => {
    // Locking the child row serializes concurrent spends, so two can't both pass the balance check.
    const [child] = await tx
      .select()
      .from(children)
      .where(
        and(eq(children.id, childId), eq(children.familyId, family.id), isNull(children.archivedAt))
      )
      .for('update');

    if (!child) {
      throw new HttpError(404, 'Child not found.');
    }

    const balance = await getBalance(tx, childId);

    if (input.type === 'withdrawal') {
      const capCents = child.capCents ?? family.defaultCapCents;

      if (capCents != null && input.amountCents > capCents) {
        throw new HttpError(
          422,
          "That's more than you're allowed to spend at once.",
          'CAP_EXCEEDED'
        );
      }

      if (input.amountCents > balance) {
        throw new HttpError(422, "You don't have enough money for that.", 'INSUFFICIENT_BALANCE');
      }
    }

    const [transaction] = await tx
      .insert(transactions)
      .values({
        childId,
        type: input.type,
        amountCents: input.amountCents,
        createdBy: parentId,
        category: input.type === 'deposit' ? input.category : null,
        comment: input.type === 'withdrawal' ? input.comment : null,
      })
      .returning();

    const newBalance =
      input.type === 'deposit' ? balance + input.amountCents : balance - input.amountCents;

    return { transaction, balance: newBalance };
  });
}
