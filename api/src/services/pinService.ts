import { eq, sql } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { db } from '../db/client';
import { families } from '../db/schema';
import { HttpError } from '../http';
import { getFamily } from './familyService';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

export async function getPinStatus(familyId: string) {
  const family = await getFamily(familyId);
  return { pinSet: !!family.pinHash };
}

export async function setPin(familyId: string, pin: string) {
  const pinHash = await bcrypt.hash(pin, 12);
  // Only sets a PIN where none exists, in one statement, so two parents can't race each other.
  const updated = await db
    .update(families)
    .set({ pinHash })
    .where(sql`${families.id} = ${familyId} AND ${families.pinHash} IS NULL`)
    .returning({ id: families.id });
  if (updated.length === 0) {
    throw new HttpError(409, 'A PIN already exists for this family.');
  }
}

export async function verifyPin(familyId: string, pin: string) {
  const family = await getFamily(familyId);

  if (!family.pinHash) {
    throw new HttpError(409, 'A PIN does not exist for this family.');
  }

  const now = new Date();
  if (family.pinLockedUntil && family.pinLockedUntil > now) {
    throw new HttpError(423, 'Too many wrong tries. Wait 5 minutes and try again.');
  }

  if (await bcrypt.compare(pin, family.pinHash)) {
    await db
      .update(families)
      .set({ pinAttempts: 0, pinLockedUntil: null })
      .where(eq(families.id, familyId));
    return;
  }

  // A lock that has run out starts a fresh count. The increment is atomic, so parallel
  // wrong guesses can't slip past the limit.
  const lockExpired = family.pinLockedUntil !== null;
  const [result] = await db
    .update(families)
    .set({
      pinAttempts: lockExpired ? 1 : sql`${families.pinAttempts} + 1`,
      pinLockedUntil: null,
    })
    .where(eq(families.id, familyId))
    .returning({ pinAttempts: families.pinAttempts });

  if (result.pinAttempts >= MAX_ATTEMPTS) {
    await db
      .update(families)
      .set({ pinLockedUntil: new Date(Date.now() + LOCK_MS), pinAttempts: 0 })
      .where(eq(families.id, familyId));
    throw new HttpError(423, 'Too many wrong tries. Wait 5 minutes and try again.');
  }
  throw new HttpError(401, 'Incorrect PIN.');
}

export async function changePin(familyId: string, currentPin: string, newPin: string) {
  // Same lockout rules as unlocking, so changing the PIN can't be used to guess it.
  await verifyPin(familyId, currentPin);
  const pinHash = await bcrypt.hash(newPin, 12);
  await db.update(families).set({ pinHash }).where(eq(families.id, familyId));
}
