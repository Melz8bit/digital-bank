// Response shapes. Dates are strings because JSON has no Date type.

export type Child = {
  id: string;
  familyId: string;
  name: string;
  avatar: string;
  colorHex: string;
  capCents: number | null;
  archivedAt: string | null;
  createdAt: string;
};

export type Transaction = {
  id: string;
  childId: string;
  type: 'deposit' | 'withdrawal';
  amountCents: number;
  category: string | null;
  comment: string | null;
  createdBy: string | null;
  createdAt: string;
};

export type Family = {
  id: string;
  name: string;
  defaultCapCents: number | null;
};

export type ParentSummary = {
  id: string;
  email: string;
  createdAt: string;
};

export type InviteCode = {
  id: string;
  kind: 'parent' | 'family';
  code: string;
  note: string | null;
  expiresAt: string;
  createdAt: string;
};

/** What the join screen learns from a code before the person signs up. */
export type InviteLookup = { kind: 'parent'; familyName: string } | { kind: 'family' };

/** The logged-in grown-up, from GET /auth/me. */
export type Me = {
  id: string;
  email: string;
  familyId: string;
  isAdmin: boolean;
};

/** One bucket of the income vs. spending chart. `weekStart` is a YYYY-MM-DD Monday. */
export type SummaryWeek = {
  weekStart: string;
  incomeCents: number;
  spendingCents: number;
};
