ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" timestamp with time zone;
--> statement-breakpoint
UPDATE "users" SET "emailVerifiedAt" = now() WHERE "emailVerifiedAt" IS NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "accountTokens" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "type" varchar(32) NOT NULL,
  "tokenHash" varchar(64) NOT NULL UNIQUE,
  "expiresAt" timestamp with time zone NOT NULL,
  "usedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "account_tokens_user_type_created_idx" ON "accountTokens" ("userId", "type", "createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "account_tokens_expiry_idx" ON "accountTokens" ("expiresAt");
