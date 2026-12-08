import { randomInt } from 'node:crypto';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import type { InviteLookup } from '@digital-bank/shared';
import { db } from '../db/client';
import { families, inviteCodes } from '../db/schema';
import { HttpError } from '../http';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_OPEN_PARENT_INVITES = 5; // per family
const MAX_OPEN_FAMILY_INVITES = 20; // across the whole bank
// No 0/O or 1/I/L, so a code read aloud or copied by hand can't be misread.
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 8;

const INVALID = 'That invite is not valid. It may have been used or expired. Ask for a new one.';

export function normalizeInviteCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function generateInviteCode() {
  let code = '';
  for (let i = 0; i < INVITE_LENGTH; i++) {
    code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  }
  return code;
}

const inviteColumns = {
  id: inviteCodes.id,
  kind: inviteCodes.kind,
  code: inviteCodes.code,
  note: inviteCodes.note,
  expiresAt: inviteCodes.expiresAt,
  createdAt: inviteCodes.createdAt,
};

const open = () => and(isNull(inviteCodes.usedAt), gt(inviteCodes.expiresAt, new Date()));

async function insertInvite(values: {
  kind: 'parent' | 'family';
  familyId: string | null;
  createdBy: string | null;
  note?: string;
}) {
  // 31^8 ≈ 850 billion codes, so a collision is very unlikely; retry a few times anyway.
  for (let attempt = 0; attempt < 5; attempt++) {
    const [invite] = await db
      .insert(inviteCodes)
      .values({
        ...values,
        note: values.note || null,
        code: generateInviteCode(),
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      })
      .onConflictDoNothing({ target: inviteCodes.code })
      .returning(inviteColumns);
    if (invite) return invite;
  }
  throw new Error('Could not generate a unique invite code');
}

// ---- grown-up invites: join an existing family ----

export async function listParentInvites(familyId: string) {
  return db
    .select(inviteColumns)
    .from(inviteCodes)
    .where(and(eq(inviteCodes.kind, 'parent'), eq(inviteCodes.familyId, familyId), open()))
    .orderBy(desc(inviteCodes.createdAt));
}

export async function createParentInvite(familyId: string, parentId: string) {
  if ((await listParentInvites(familyId)).length >= MAX_OPEN_PARENT_INVITES) {
    throw new HttpError(409, 'You already have 5 open invites. Cancel one first.');
  }
  return insertInvite({ kind: 'parent', familyId, createdBy: parentId });
}

export async function deleteParentInvite(familyId: string, inviteId: string) {
  const deleted = await db
    .delete(inviteCodes)
    .where(
      and(
        eq(inviteCodes.id, inviteId),
        eq(inviteCodes.kind, 'parent'),
        eq(inviteCodes.familyId, familyId)
      )
    )
    .returning({ id: inviteCodes.id });
  if (deleted.length === 0) {
    throw new HttpError(404, 'Invite not found.');
  }
}

// ---- new-family invites: admin only ----

export async function listFamilyInvites() {
  return db
    .select(inviteColumns)
    .from(inviteCodes)
    .where(and(eq(inviteCodes.kind, 'family'), open()))
    .orderBy(desc(inviteCodes.createdAt));
}

/** `createdBy` is null when made from the command line (the very first family). */
export async function createFamilyInvite(createdBy: string | null, note?: string) {
  if ((await listFamilyInvites()).length >= MAX_OPEN_FAMILY_INVITES) {
    throw new HttpError(409, 'There are already 20 open new-family invites. Cancel some first.');
  }
  return insertInvite({ kind: 'family', familyId: null, createdBy, note });
}

export async function deleteFamilyInvite(inviteId: string) {
  const deleted = await db
    .delete(inviteCodes)
    .where(and(eq(inviteCodes.id, inviteId), eq(inviteCodes.kind, 'family')))
    .returning({ id: inviteCodes.id });
  if (deleted.length === 0) {
    throw new HttpError(404, 'Invite not found.');
  }
}

// ---- using an invite ----

/** What the join screen needs to show the right form. Unknown, used and expired codes all 404. */
export async function lookupInvite(code: string): Promise<InviteLookup> {
  const [row] = await db
    .select({ kind: inviteCodes.kind, familyName: families.name })
    .from(inviteCodes)
    .leftJoin(families, eq(families.id, inviteCodes.familyId))
    .where(and(eq(inviteCodes.code, normalizeInviteCode(code)), open()));

  if (!row) throw new HttpError(404, INVALID);
  return row.kind === 'family'
    ? { kind: 'family' }
    : { kind: 'parent', familyName: row.familyName ?? 'your family' };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Locks and returns a usable invite inside a signup transaction, or throws.
 * The row lock means two people racing with the same code can't both use it.
 */
export async function claimInvite(tx: Tx, code: string) {
  const [invite] = await tx
    .select()
    .from(inviteCodes)
    .where(eq(inviteCodes.code, normalizeInviteCode(code)))
    .for('update');

  if (!invite || invite.usedAt || invite.expiresAt <= new Date()) {
    throw new HttpError(400, INVALID);
  }
  return invite;
}

export async function markInviteUsed(tx: Tx, inviteId: string, parentId: string) {
  await tx
    .update(inviteCodes)
    .set({ usedAt: new Date(), usedBy: parentId })
    .where(eq(inviteCodes.id, inviteId));
}
