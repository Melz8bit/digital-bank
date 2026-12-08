import { and, asc, eq, isNull } from 'drizzle-orm';
import {
  CHILD_AVATARS,
  CHILD_COLORS,
  type CreateChildInput,
  type UpdateChildInput,
} from '@digital-bank/shared';
import { db } from '../db/client';
import { children } from '../db/schema';
import { HttpError } from '../http';

function activeChild(familyId: string, childId: string) {
  return and(
    eq(children.id, childId),
    eq(children.familyId, familyId),
    isNull(children.archivedAt)
  );
}

export async function listChildren(familyId: string) {
  return db
    .select()
    .from(children)
    .where(and(eq(children.familyId, familyId), isNull(children.archivedAt)))
    .orderBy(asc(children.createdAt));
}

export async function createChild(familyId: string, input: CreateChildInput) {
  // Without a choice, each new kid gets the next color and animal so siblings look different.
  const count = (await listChildren(familyId)).length;
  const [child] = await db
    .insert(children)
    .values({
      familyId,
      name: input.name,
      avatar: input.avatar ?? CHILD_AVATARS[count % CHILD_AVATARS.length],
      colorHex: input.colorHex ?? CHILD_COLORS[count % CHILD_COLORS.length],
      capCents: input.capCents ?? null,
    })
    .returning();
  return child;
}

export async function updateChild(familyId: string, childId: string, input: UpdateChildInput) {
  const [child] = await db
    .update(children)
    .set(input)
    .where(activeChild(familyId, childId))
    .returning();
  if (!child) {
    throw new HttpError(404, 'Child not found.');
  }
  return child;
}

/**
 * "Remove" keeps the row and its history (archived kids drop out of every list and total).
 * Nothing in the app un-archives yet; a parent could restore one by clearing archived_at.
 */
export async function archiveChild(familyId: string, childId: string) {
  const [child] = await db
    .update(children)
    .set({ archivedAt: new Date() })
    .where(activeChild(familyId, childId))
    .returning({ id: children.id });
  if (!child) {
    throw new HttpError(404, 'Child not found.');
  }
}
