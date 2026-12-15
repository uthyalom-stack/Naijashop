CREATE TABLE IF NOT EXISTS "onboardingDrafts" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" integer NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "businessName" varchar(160),
  "industryId" varchar(80),
  "businessType" varchar(120),
  "contactEmail" varchar(320),
  "phone" varchar(32),
  "address" varchar(255),
  "city" varchar(120),
  "state" varchar(120),
  "setupMode" varchar(24) DEFAULT 'self_service' NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
