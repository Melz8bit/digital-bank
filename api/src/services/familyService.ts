import { and, asc, eq } from 'drizzle-orm';
import type { UpdateFamilyInput } from '@digital-bank/shared';
import { db } from '../db/client';
import { families, parents } from '../db/schema';
import { HttpError } from '../http';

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
