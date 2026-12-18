ALTER TABLE "tests" ADD COLUMN "review" text;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "tests" ADD COLUMN "late_payment" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tests" ADD CONSTRAINT "tests_review_valid" CHECK ("tests"."review" IS NULL OR "tests"."review" IN ('held', 'approved', 'rejected'));