import type { NextFunction, Request, Response } from 'express';

/**
 * A small in-memory limiter, enough for one API process on the Pi.
 * Counts requests per client IP in a fixed window; past the limit it answers 429.
 */
export function rateLimit({ windowMs, max }: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = req.ip ?? 'unknown';
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
      // Drop stale entries now and then so the map can't grow forever.
      if (hits.size > 1000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
    }

    entry.count++;
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ message: 'Too many tries. Wait a few minutes and try again.' });
    }
    next();
  };
}

// 10 login attempts per 15 minutes per IP slows down password guessing.
export const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

// Invite lookups and signups: plenty for a real person, far too few to guess codes.
export const inviteLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
