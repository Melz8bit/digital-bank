import { randomInt } from 'node:crypto';
import { and, asc, desc, eq, gt, isNull } from 'drizzle-orm';
import type { UpdateFamilyInput } from '@digital-bank/shared';
import { db } from '../db/client';
import { families, inviteCodes, parents } from '../db/schema';
import { HttpError } from '../http';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ACTIVE_INVITES = 5;
// No 0/O or 1/I/L, so a code read aloud or copied by hand can't be misread.
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 8;

export async function getFamily(familyId: string) {
  const [family] = await db.select().from(families).where(eq(families.id, familyId));
  if (!family) {
    throw new HttpError(401, 'This account no longer exists', 'SESSION_INVALID');
  }
  return family;
}

/** Kept for services that only know the parent. */
export async function getFamilyForParent(parentId: string) {
  const [parent] = await db.select().from(parents).where(eq(parents.id, parentId));
  if (!parent) {
    throw new HttpError(401, 'This account no longer exists', 'SESSION_INVALID');
  }
  return getFamily(parent.familyId);
}

/** The public view of a family: never the PIN hash or lockout counters. */
export function toFamilyResponse(family: typeof families.$inferSelect) {
  return { id: family.id, name: family.name, defaultCapCents: family.defaultCapCents };
}

export async function updateFamily(familyId: string, input: UpdateFamilyInput) {
  const [family] = await db
    .update(families)
    .set(input)
    .where(eq(families.id, familyId))
    .returning();
  return family;
}

export async function listParents(familyId: string) {
  return db
    .select({ id: parents.id, email: parents.email, createdAt: parents.createdAt })
    .from(parents)
    .where(eq(parents.familyId, familyId))
    .orderBy(asc(parents.createdAt));
}

export async function removeParent(familyId: string, actingParentId: string, parentId: string) {
  if (parentId === actingParentId) {
    throw new HttpError(400, "You can't remove yourself.");
  }
  const deleted = await db
    .delete(parents)
    .where(and(eq(parents.id, parentId), eq(parents.familyId, familyId)))
    .returning({ id: parents.id });
  if (deleted.length === 0) {
    throw new HttpError(404, 'Parent not found.');
  }
}

export function normalizeInviteCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function generateInviteCode() {
  let code = '';
  for (let i = 0; i < INVITE_LENGTH; i++) {
    code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  }
  return code;
}

const inviteColumns = {
  id: inviteCodes.id,
  code: inviteCodes.code,
  expiresAt: inviteCodes.expiresAt,
  createdAt: inviteCodes.createdAt,
};

function activeInvitesFor(familyId: string) {
  return and(
    eq(inviteCodes.familyId, familyId),
    isNull(inviteCodes.usedAt),
    gt(inviteCodes.expiresAt, new Date())
  );
}

export async function listInvites(familyId: string) {
  return db
    .select(inviteColumns)
    .from(inviteCodes)
    .where(activeInvitesFor(familyId))
    .orderBy(desc(inviteCodes.createdAt));
}

export async function createInvite(familyId: string, parentId: string) {
  const active = await listInvites(familyId);
  if (active.length >= MAX_ACTIVE_INVITES) {
    throw new HttpError(409, 'You already have 5 open invite codes. Cancel one first.');
  }

  // 31^8 ≈ 850 billion codes, so a collision is very unlikely; retry a few times anyway.
  for (let attempt = 0; attempt < 5; attempt++) {
    const [invite] = await db
      .insert(inviteCodes)
      .values({
        familyId,
        code: generateInviteCode(),
        createdBy: parentId,
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      })
      .onConflictDoNothing({ target: inviteCodes.code })
      .returning(inviteColumns);
    if (invite) return invite;
  }
  throw new Error('Could not generate a unique invite code');
}

export async function deleteInvite(familyId: string, inviteId: string) {
  const deleted = await db
    .delete(inviteCodes)
    .where(and(eq(inviteCodes.id, inviteId), eq(inviteCodes.familyId, familyId)))
    .returning({ id: inviteCodes.id });
  if (deleted.length === 0) {
    throw new HttpError(404, 'Invite not found.');
  }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Locks and returns a usable invite inside a signup transaction, or throws.
 * The row lock means two people racing with the same code can't both join.
 */
export async function claimInvite(tx: Tx, code: string) {
  const [invite] = await tx
    .select()
    .from(inviteCodes)
    .where(eq(inviteCodes.code, normalizeInviteCode(code)))
    .for('update');

  if (!invite || invite.usedAt || invite.expiresAt <= new Date()) {
    throw new HttpError(400, 'That invite code is not valid. Ask for a new one.');
  }
  return invite;
}

export async function markInviteUsed(tx: Tx, inviteId: string, parentId: string) {
  await tx
    .update(inviteCodes)
    .set({ usedAt: new Date(), usedBy: parentId })
    .where(eq(inviteCodes.id, inviteId));
}
