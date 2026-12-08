import { Router } from 'express';
import z from 'zod';
import { UpdateFamilyInputSchema } from '@digital-bank/shared';
import { requireAuth } from '../middleware/requireAuth';
import {
  getFamily,
  listParents,
  removeParent,
  toFamilyResponse,
  updateFamily,
} from '../services/familyService';
import {
  createParentInvite,
  deleteParentInvite,
  listParentInvites,
} from '../services/inviteService';
import { HttpError, parseOr400, route } from '../http';

function idParam(value: string, what: string) {
  if (!z.uuid().safeParse(value).success) {
    throw new HttpError(404, `${what} not found.`);
  }
  return value;
}

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  route(async (req, res) => {
    // Pick the public fields explicitly: the row also holds the PIN hash.
    res.status(200).json({ family: toFamilyResponse(await getFamily(req.familyId!)) });
  })
);

router.patch(
  '/',
  route(async (req, res) => {
    const input = parseOr400(UpdateFamilyInputSchema, req.body);
    res.status(200).json({ family: toFamilyResponse(await updateFamily(req.familyId!, input)) });
  })
);

router.get(
  '/parents',
  route(async (req, res) => {
    res.status(200).json({ parents: await listParents(req.familyId!) });
  })
);

router.delete(
  '/parents/:parentId',
  route(async (req, res) => {
    const parentId = idParam(req.params.parentId, 'Parent');
    await removeParent(req.familyId!, req.parentId!, parentId);
    res.status(204).end();
  })
);

router.get(
  '/invites',
  route(async (req, res) => {
    res.status(200).json({ invites: await listParentInvites(req.familyId!) });
  })
);

router.post(
  '/invites',
  route(async (req, res) => {
    res.status(201).json({ invite: await createParentInvite(req.familyId!, req.parentId!) });
  })
);

router.delete(
  '/invites/:inviteId',
  route(async (req, res) => {
    const inviteId = idParam(req.params.inviteId, 'Invite');
    await deleteParentInvite(req.familyId!, inviteId);
    res.status(204).end();
  })
);

export default router;
