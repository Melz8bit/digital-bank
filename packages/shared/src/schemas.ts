import z from 'zod';

const MAX_CENTS = 10_000_000; // $100,000: well past anything a family app needs

const email = z.email('Enter a valid email address.');
const newPassword = z.string().min(8, 'Password must be at least 8 characters.');
const pin = z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits.');
const amountCents = z
  .int('Enter an amount in dollars and cents.')
  .positive('Enter an amount bigger than zero.')
  .max(MAX_CENTS, 'That amount is too big.');
// A spending cap per withdrawal, or null for "no limit".
const capCents = z.int().min(0, 'The limit cannot be negative.').max(MAX_CENTS).nullable();

// Signup is invite-only. A 'family' invite also needs a family name (checked on the server,
// which knows the invite's kind); a 'parent' invite joins the family it was made for.
export const SignupInputSchema = z.object({
  email,
  password: newPassword,
  inviteCode: z
    .string('You need an invite to sign up.')
    .trim()
    .min(1, 'You need an invite to sign up.'),
  familyName: z.string().trim().max(60, 'That name is too long.').optional(),
});
export type SignupInput = z.infer<typeof SignupInputSchema>;

export const CreateFamilyInviteInputSchema = z.object({
  // Who it's for, so the admin can tell open invites apart. Never shown to the invitee.
  note: z.string().trim().max(80, 'Keep the note short.').optional(),
});
export type CreateFamilyInviteInput = z.infer<typeof CreateFamilyInviteInputSchema>;

export const LoginInputSchema = z.object({
  email,
  // Any non-empty password may be tried; length rules only apply when choosing one.
  password: z.string().min(1, 'Enter your password.'),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword,
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

export const PinInputSchema = z.object({ pin });
export type PinInput = z.infer<typeof PinInputSchema>;

export const ChangePinInputSchema = z.object({
  currentPin: pin,
  newPin: pin,
});
export type ChangePinInput = z.infer<typeof ChangePinInputSchema>;

export const CHILD_COLORS = [
  '#8B5CF6', // purple
  '#F97316', // orange
  '#3B82F6', // blue
  '#EC4899', // pink
  '#10B981', // green
  '#EF4444', // red
  '#14B8A6', // teal
  '#EAB308', // yellow
] as const;

export const CHILD_AVATARS = [
  '🐷',
  '🐶',
  '🐱',
  '🦊',
  '🐼',
  '🦁',
  '🐸',
  '🐵',
  '🦄',
  '🐙',
  '🐢',
  '🐰',
  '🐻',
  '🐨',
  '🦖',
] as const;

const childName = z
  .string()
  .trim()
  .min(1, 'Give your kid a name.')
  .max(40, 'That name is too long.');
const colorHex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Pick a color.');
const avatar = z.string().min(1).max(16);

export const CreateChildInputSchema = z.object({
  name: childName,
  avatar: avatar.optional(),
  colorHex: colorHex.optional(),
  capCents: capCents.optional(),
});
export type CreateChildInput = z.infer<typeof CreateChildInputSchema>;

export const UpdateChildInputSchema = z
  .object({ name: childName, avatar, colorHex, capCents })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update.' });
export type UpdateChildInput = z.infer<typeof UpdateChildInputSchema>;

export const UpdateFamilyInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Give your family a name.').max(60, 'That name is too long.'),
    defaultCapCents: capCents,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Nothing to update.' });
export type UpdateFamilyInput = z.infer<typeof UpdateFamilyInputSchema>;

export const DEPOSIT_CATEGORIES = ['allowance', 'gift', 'chore', 'other'] as const;
export type DepositCategory = (typeof DEPOSIT_CATEGORIES)[number];

export const TransactionInputSchema = z.discriminatedUnion(
  'type',
  [
    z.object({
      type: z.literal('deposit'),
      amountCents,
      category: z.enum(DEPOSIT_CATEGORIES, 'Pick where the money came from.'),
    }),
    z.object({
      type: z.literal('withdrawal'),
      amountCents,
      comment: z
        .string('Tell us what you are spending it on.')
        .trim()
        .min(1, 'Tell us what you are spending it on.')
        .max(120, 'Keep it short: 120 characters at most.'),
    }),
  ],
  'Choose Add money or Spend.'
);
export type TransactionInput = z.infer<typeof TransactionInputSchema>;
