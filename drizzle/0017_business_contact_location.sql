ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "contactEmail" varchar(320);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "phone" varchar(32);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "address" varchar(255);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "city" varchar(120);
--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "state" varchar(120);
--> statement-breakpoint
ALTER TABLE "onboardingRequests" ADD COLUMN IF NOT EXISTS "phone" varchar(32);
--> statement-breakpoint
ALTER TABLE "onboardingRequests" ADD COLUMN IF NOT EXISTS "address" varchar(255);
--> statement-breakpoint
ALTER TABLE "onboardingRequests" ADD COLUMN IF NOT EXISTS "city" varchar(120);
--> statement-breakpoint
ALTER TABLE "onboardingRequests" ADD COLUMN IF NOT EXISTS "state" varchar(120);
