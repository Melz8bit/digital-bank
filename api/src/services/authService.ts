import type { ChangePasswordInput, LoginInput, Me, SignupInput } from '@digital-bank/shared';
import { db } from '../db/client';
import { families, parents } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { isAdminEmail, JWT_SECRET } from '../env';
import { HttpError } from '../http';
import { claimInvite, markInviteUsed } from './inviteService';

const BCRYPT_ROUNDS = 12;
const EMAIL_TAKEN = 'An account with this email already exists. Try logging in.';

function issueToken(parent: typeof parents.$inferSelect) {
  const token = jwt.sign({ sub: parent.id }, JWT_SECRET, { expiresIn: '30d' });
  return {
    token,
    parent: { id: parent.id, email: parent.email, familyId: parent.familyId },
  };
}

/**
 * Invite-only. The invite is checked first, so a made-up code can't be used to find out
 * which emails already have accounts.
 */
export async function signup(input: SignupInput) {
  const email = input.email.toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const parent = await db
    .transaction(async (tx) => {
      const invite = await claimInvite(tx, input.inviteCode);

      const [existing] = await tx.select().from(parents).where(eq(parents.email, email));
      if (existing) throw new HttpError(409, EMAIL_TAKEN);

      let familyId: string;
      if (invite.kind === 'family') {
        if (!input.familyName) throw new HttpError(400, 'Give your family a name.');
        const [family] = await tx.insert(families).values({ name: input.familyName }).returning();
        familyId = family.id;
      } else {
        // Joining an existing family: its PIN already exists, so this grown-up skips PIN setup.
        familyId = invite.familyId!;
      }

      const [created] = await tx
        .insert(parents)
        .values({ familyId, email, passwordHash })
        .returning();
      await markInviteUsed(tx, invite.id, created.id);
      return created;
    })
    .catch((err) => {
      // Two signups with the same email at once: the unique index rejects the second one.
      if (err?.cause?.code === '23505' || err?.code === '23505') {
        throw new HttpError(409, EMAIL_TAKEN);
      }
      throw err;
    });

  return issueToken(parent);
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

export async function getMe(parentId: string): Promise<Me> {
  const [parent] = await db.select().from(parents).where(eq(parents.id, parentId));
  if (!parent) throw new HttpError(401, 'This account no longer exists', 'SESSION_INVALID');
  return {
    id: parent.id,
    email: parent.email,
    familyId: parent.familyId,
    isAdmin: isAdminEmail(parent.email),
  };
}

export async function changePassword(parentId: string, input: ChangePasswordInput) {
  const [parent] = await db.select().from(parents).where(eq(parents.id, parentId));
  if (!parent || !(await bcrypt.compare(input.currentPassword, parent.passwordHash))) {
    throw new HttpError(400, 'Your current password is not right.');
  }
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await db.update(parents).set({ passwordHash }).where(eq(parents.id, parentId));
}
