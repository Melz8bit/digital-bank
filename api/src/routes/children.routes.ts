import { Router } from 'express';
import z from 'zod';
import {
  CreateChildInputSchema,
  TransactionInputSchema,
  UpdateChildInputSchema,
} from '@digital-bank/shared';
import { requireAuth } from '../middleware/requireAuth';
import { archiveChild, createChild, listChildren, updateChild } from '../services/childService';
import { createTransaction } from '../services/transactionService';
import { HttpError, parseOr400, route } from '../http';

// A malformed id is "not found", not a Postgres type error (500).
function childIdParam(value: string) {
  if (!z.uuid().safeParse(value).success) {
    throw new HttpError(404, 'Child not found.');
  }
  return value;
}

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  route(async (req, res) => {
    res.status(200).json({ children: await listChildren(req.familyId!) });
  })
);

router.post(
  '/',
  route(async (req, res) => {
    const input = parseOr400(CreateChildInputSchema, req.body);
    res.status(201).json({ child: await createChild(req.familyId!, input) });
  })
);

router.patch(
  '/:childId',
  route(async (req, res) => {
    const childId = childIdParam(req.params.childId);
    const input = parseOr400(UpdateChildInputSchema, req.body);
    res.status(200).json({ child: await updateChild(req.familyId!, childId, input) });
  })
);

router.delete(
  '/:childId',
  route(async (req, res) => {
    const childId = childIdParam(req.params.childId);
    await archiveChild(req.familyId!, childId);
    res.status(204).end();
  })
);

router.post(
  '/:childId/transactions',
  route(async (req, res) => {
    const childId = childIdParam(req.params.childId);
    const input = parseOr400(TransactionInputSchema, req.body);
    res.status(201).json(await createTransaction(req.familyId!, req.parentId!, childId, input));
  })
);

export default router;
