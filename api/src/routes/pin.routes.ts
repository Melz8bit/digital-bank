import { Router } from 'express';
import { ChangePinInputSchema, PinInputSchema } from '@digital-bank/shared';
import { changePin, getPinStatus, setPin, verifyPin } from '../services/pinService';
import { requireAuth } from '../middleware/requireAuth';
import { parseOr400, route } from '../http';

const router = Router();
router.use(requireAuth);

router.get(
  '/status',
  route(async (req, res) => {
    res.status(200).json(await getPinStatus(req.familyId!));
  })
);

router.post(
  '/set',
  route(async (req, res) => {
    const { pin } = parseOr400(PinInputSchema, req.body);
    await setPin(req.familyId!, pin);
    res.status(201).json({ message: 'PIN set successfully.' });
  })
);

router.post(
  '/verify',
  route(async (req, res) => {
    const { pin } = parseOr400(PinInputSchema, req.body);
    await verifyPin(req.familyId!, pin);
    res.status(200).json({ message: 'PIN verified successfully.' });
  })
);

router.post(
  '/change',
  route(async (req, res) => {
    const { currentPin, newPin } = parseOr400(ChangePinInputSchema, req.body);
    await changePin(req.familyId!, currentPin, newPin);
    res.status(200).json({ message: 'PIN changed.' });
  })
);

export default router;
