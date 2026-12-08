import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text, timestamp, uuid, index } from 'drizzle-orm/pg-core';

export const families = pgTable('families', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  pinHash: text('pin_hash'),
  pinAttempts: integer('pin_attempts').notNull().default(0),
  pinLockedUntil: timestamp('pin_locked_until', { withTimezone: true }),
  defaultCapCents: integer('default_cap_cents'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const parents = pgTable('parents', {
  id: uuid('id').primaryKey().defaultRandom(),
  familyId: uuid('family_id')
    .notNull()
    .references(() => families.id, { onDelete: 'cascade' }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const children = pgTable('children', {
  id: uuid('id').primaryKey().defaultRandom(),
  familyId: uuid('family_id')
    .notNull()
    .references(() => families.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  avatar: text('avatar').notNull().default('default'),
  colorHex: text('color_hex').notNull().default('#4F8EF7'),
  capCents: integer('cap_cents'),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    amountCents: integer('amount_cents').notNull(),
    category: text('category'),
    comment: text('comment'),
    // Nullable so removing a co-parent keeps the money history; the row just loses its author.
    createdBy: uuid('created_by').references(() => parents.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('amount_positive', sql`${t.amountCents} > 0`),
    check('type_check', sql`${t.type} IN ('deposit', 'withdrawal')`),
    index('transactions_child_created_idx').on(t.childId, t.createdAt.desc()),
  ]
);

// One-time codes a parent shares so a second parent can join the same family at signup.
// Signup is invite-only. Two kinds of one-time code:
//   'parent' - a grown-up joins an existing family (familyId set; any parent can make one)
//   'family' - someone starts a brand-new family (familyId null; only admins can make one)
export const inviteCodes = pgTable(
  'invite_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: text('kind').notNull().default('parent'),
    familyId: uuid('family_id').references(() => families.id, { onDelete: 'cascade' }),
    code: text('code').notNull().unique(),
    createdBy: uuid('created_by').references(() => parents.id, { onDelete: 'set null' }),
    note: text('note'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    usedBy: uuid('used_by').references(() => parents.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('invite_kind_check', sql`${t.kind} IN ('parent', 'family')`),
    check('invite_family_matches_kind', sql`(${t.kind} = 'parent') = (${t.familyId} IS NOT NULL)`),
  ]
);
