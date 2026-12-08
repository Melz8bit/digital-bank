import { Router } from 'express';
import {
  ChangePasswordInputSchema,
  LoginInputSchema,
  SignupInputSchema,
} from '@digital-bank/shared';
import { changePassword, login, signup } from '../services/authService';
import { parseOr400, route } from '../http';
import { requireAuth } from '../middleware/requireAuth';
import { loginLimiter } from '../middleware/rateLimit';

const router = Router();

router.post(
  '/signup',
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
