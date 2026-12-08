import 'dotenv/config';

export const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set');
}

export const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:19006';

// Grown-ups (by login email) who may invite brand-new families. Comma-separated.
export const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isAdminEmail(email: string) {
  return ADMIN_EMAILS.has(email.toLowerCase());
}
