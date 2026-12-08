import type { ChangePasswordInput, LoginInput, SignupInput } from '@digital-bank/shared';
import { db } from '../db/client';
import { families, parents } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../env';
import { HttpError } from '../http';
import { claimInvite, markInviteUsed } from './familyService';

const BCRYPT_ROUNDS = 12;

function issueToken(parent: typeof parents.$inferSelect) {
  const token = jwt.sign({ sub: parent.id }, JWT_SECRET, { expiresIn: '30d' });
  return {
    token,
    parent: { id: parent.id, email: parent.email, familyId: parent.familyId },
  };
}

export async function signup(input: SignupInput) {
  const email = input.email.toLowerCase();
  const [existing] = await db.select().from(parents).where(eq(parents.email, email));
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const parent = await createParent(input, email, passwordHash).catch((err) => {
    // Two signups with the same email at once: the unique index rejects the second one.
    if (err?.cause?.code === '23505' || err?.code === '23505') {
      throw new HttpError(409, 'An account with this email already exists.');
    }
    throw err;
  });

  return issueToken(parent);
}

function createParent(input: SignupInput, email: string, passwordHash: string) {
  return db.transaction(async (tx) => {
    if (input.inviteCode) {
      // Joining an existing family: no new family row, and the family's PIN already exists.
      const invite = await claimInvite(tx, input.inviteCode);
      const [joined] = await tx
        .insert(parents)
        .values({ familyId: invite.familyId, email, passwordHash })
        .returning();
      await markInviteUsed(tx, invite.id, joined.id);
      return joined;
    }

    const [family] = await tx.insert(families).values({ name: input.familyName! }).returning();
    const [created] = await tx
      .insert(parents)
      .values({ familyId: family.id, email, passwordHash })
      .returning();
    return created;
  });
}

export async function login(input: LoginInput) {
  const [parent] = await db
    .select()
    .from(parents)
    .where(eq(parents.email, input.email.toLowerCase()));

  // Same message for unknown email and wrong password, so the form can't be used to probe emails.
  if (!parent || !(await bcrypt.compare(input.password, parent.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  return issueToken(parent);
}

export async function changePassword(parentId: string, input: ChangePasswordInput) {
  const [parent] = await db.select().from(parents).where(eq(parents.id, parentId));
  if (!parent || !(await bcrypt.compare(input.currentPassword, parent.passwordHash))) {
    throw new HttpError(400, 'Your current password is not right.');
  }
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await db.update(parents).set({ passwordHash }).where(eq(parents.id, parentId));
}
