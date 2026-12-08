ALTER TABLE "invite_codes" ALTER COLUMN "family_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "invite_codes" ADD COLUMN "kind" text DEFAULT 'parent' NOT NULL;--> statement-breakpoint
ALTER TABLE "invite_codes" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "invite_codes" ADD CONSTRAINT "invite_kind_check" CHECK ("invite_codes"."kind" IN ('parent', 'family'));--> statement-breakpoint
ALTER TABLE "invite_codes" ADD CONSTRAINT "invite_family_matches_kind" CHECK (("invite_codes"."kind" = 'parent') = ("invite_codes"."family_id" IS NOT NULL));