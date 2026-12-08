import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import z from 'zod';
import { JWT_SECRET } from '../env';
import { db } from '../db/client';
import { parents } from '../db/schema';

// The client logs out on this code. Other 401s (wrong PIN, wrong password) don't carry it.
const SESSION_INVALID = 'SESSION_INVALID';

function reject(res: Response, message: string) {
  return res.status(401).json({ code: SESSION_INVALID, message });
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reject(res, 'Invalid authorization format');
  }

  let payload;
  try {
    payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
  } catch {
    return reject(res, 'Invalid JWT');
  }

  if (typeof payload === 'string' || !z.uuid().safeParse(payload.sub).success) {
    return reject(res, 'Invalid JWT format');
  }

  try {
    // A valid token can outlive its parent (a co-parent removed from the family).
    const [parent] = await db
      .select({ id: parents.id, familyId: parents.familyId })
      .from(parents)
      .where(eq(parents.id, payload.sub!));

    if (!parent) {
      return reject(res, 'This account no longer exists');
    }

    req.parentId = parent.id;
    req.familyId = parent.familyId;
    next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'An unexpected error occurred.' });
  }
}
