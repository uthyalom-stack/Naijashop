ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "accountStatus" varchar(24) NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS "suspendedAt" timestamptz,
  ADD COLUMN IF NOT EXISTS "suspensionReason" varchar(500);

ALTER TABLE "businesses"
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "operatingInfo" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "serviceLocations" jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE "onboardingDrafts"
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "operatingInfo" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "serviceLocations" jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS "users_account_status_idx" ON "users" ("accountStatus");

ALTER TABLE "onboardingRequests"
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "operatingInfo" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "serviceLocations" jsonb NOT NULL DEFAULT '[]'::jsonb;
