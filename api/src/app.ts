import express from 'express';
import cors from 'cors';
import { CORS_ORIGIN } from './env';
import authRouter from './routes/auth.routes';
import pinRouter from './routes/pin.routes';
import childrenRouter from './routes/children.routes';
import transactionsRouter from './routes/transactions.routes';
import familyRouter from './routes/family.routes';
import adminRouter from './routes/admin.routes';
import { errorHandler } from './http';

export function createApp() {
  const app = express();
  // Behind nginx and the Cloudflare tunnel in production, so req.ip is the real client
  // (the login rate limiter keys on it).
  app.set('trust proxy', 'loopback, uniquelocal');
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json({ limit: '20kb' }));

  app.use('/auth', authRouter);
  app.use('/pin', pinRouter);
  app.use('/children', childrenRouter);
  app.use('/transactions', transactionsRouter);
  app.use('/family', familyRouter);
  app.use('/admin', adminRouter);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use((_req, res) => {
    res.status(404).json({ message: 'Not found.' });
  });
  app.use(errorHandler);

  return app;
}
