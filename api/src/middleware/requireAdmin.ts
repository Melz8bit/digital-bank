import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { parents } from '../db/schema';
import { isAdminEmail } from '../env';

/** After requireAuth: only grown-ups listed in ADMIN_EMAILS get through. */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const [parent] = await db
      .select({ email: parents.email })
      .from(parents)
      .where(eq(parents.id, req.parentId!));
    if (!parent || !isAdminEmail(parent.email)) {
      return res.status(403).json({ message: 'Only the bank owner can do that.' });
    }
    next();
  } catch (err) {
    next(err);
  }
}
