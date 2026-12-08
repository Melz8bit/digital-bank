import { Router } from 'express';
import {
  ChangePasswordInputSchema,
  LoginInputSchema,
  SignupInputSchema,
} from '@digital-bank/shared';
import { changePassword, getMe, login, signup } from '../services/authService';
import { lookupInvite } from '../services/inviteService';
import { parseOr400, route } from '../http';
import { requireAuth } from '../middleware/requireAuth';
import { inviteLimiter, loginLimiter } from '../middleware/rateLimit';

const router = Router();

// The join screen calls this first to know which form to show.
router.get(
  '/invites/:code',
  inviteLimiter,
  route(async (req, res) => {
    res.status(200).json({ invite: await lookupInvite(req.params.code) });
  })
);

router.post(
  '/signup',
  inviteLimiter,
  route(async (req, res) => {
    const input = parseOr400(SignupInputSchema, req.body);
    res.status(201).json(await signup(input));
  })
);

router.post(
  '/login',
  loginLimiter,
  route(async (req, res) => {
    const input = parseOr400(LoginInputSchema, req.body);
    res.status(200).json(await login(input));
  })
);

router.get(
  '/me',
  requireAuth,
  route(async (req, res) => {
    res.status(200).json({ me: await getMe(req.parentId!) });
  })
);

router.post(
  '/password',
  requireAuth,
  route(async (req, res) => {
    const input = parseOr400(ChangePasswordInputSchema, req.body);
    await changePassword(req.parentId!, input);
    res.status(200).json({ message: 'Password changed.' });
  })
);

export default router;
