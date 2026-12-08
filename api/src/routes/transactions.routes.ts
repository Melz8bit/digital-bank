import { Router } from 'express';
import z from 'zod';
import { requireAuth } from '../middleware/requireAuth';
import {
  getFamilyBalances,
  getWeeklySummary,
  listFamilyTransactions,
} from '../services/transactionService';
import { HttpError, route } from '../http';

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const ListQuerySchema = z.object({
  childId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const SummaryQuerySchema = z.object({
  childId: z.uuid().optional(),
  weeks: z.coerce.number().int().min(1).max(52).default(8),
  tz: z.string().refine(isTimeZone).default('UTC'),
});

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  route(async (req, res) => {
    const result = ListQuerySchema.safeParse(req.query);
    if (!result.success) {
      throw new HttpError(400, 'Invalid filter.');
    }
    const { childId, limit } = result.data;

    const [balances, transactions] = await Promise.all([
      getFamilyBalances(req.familyId!),
      listFamilyTransactions(req.familyId!, childId, limit),
    ]);

    res.status(200).json({ balances, transactions });
  })
);

router.get(
  '/summary',
  route(async (req, res) => {
    const result = SummaryQuerySchema.safeParse(req.query);
    if (!result.success) {
      throw new HttpError(400, 'Invalid filter.');
    }
    const { childId, weeks, tz } = result.data;
    const summary = await getWeeklySummary(req.familyId!, { childId, weeks, timeZone: tz });
    res.status(200).json({ weeks: summary });
  })
);

export default router;
