import { Router } from 'express';
import z from 'zod';
import { CreateFamilyInviteInputSchema } from '@digital-bank/shared';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import {
  createFamilyInvite,
  deleteFamilyInvite,
  listFamilyInvites,
} from '../services/inviteService';
import { HttpError, parseOr400, route } from '../http';

// Bank-owner tools: invites that let a brand-new family sign up.
const router = Router();
router.use(requireAuth, requireAdmin);

router.get(
  '/invites',
  route(async (_req, res) => {
    res.status(200).json({ invites: await listFamilyInvites() });
  })
);

router.post(
  '/invites',
  route(async (req, res) => {
    const { note } = parseOr400(CreateFamilyInviteInputSchema, req.body ?? {});
    res.status(201).json({ invite: await createFamilyInvite(req.parentId!, note) });
  })
);

router.delete(
  '/invites/:inviteId',
  route(async (req, res) => {
    if (!z.uuid().safeParse(req.params.inviteId).success) {
      throw new HttpError(404, 'Invite not found.');
    }
    await deleteFamilyInvite(req.params.inviteId);
    res.status(204).end();
  })
);

export default router;
