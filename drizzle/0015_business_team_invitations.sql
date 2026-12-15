CREATE TABLE IF NOT EXISTS "businessInvitations" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "invitedEmail" varchar(320) NOT NULL,
  "role" varchar(24) NOT NULL,
  "tokenHash" varchar(64) NOT NULL UNIQUE,
  "invitedByUserId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "expiresAt" timestamp with time zone NOT NULL,
  "acceptedAt" timestamp with time zone,
  "revokedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_invitations_business_created_idx" ON "businessInvitations" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_invitations_email_idx" ON "businessInvitations" ("businessId", "invitedEmail", "expiresAt");
