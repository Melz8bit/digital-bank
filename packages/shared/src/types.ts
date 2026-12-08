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
  code: string;
  expiresAt: string;
  createdAt: string;
};

/** One bucket of the income vs. spending chart. `weekStart` is a YYYY-MM-DD Monday. */
export type SummaryWeek = {
  weekStart: string;
  incomeCents: number;
  spendingCents: number;
};
