CREATE TABLE IF NOT EXISTS "mediaAssets" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "uploadedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "purpose" varchar(24) NOT NULL,
  "fileName" varchar(180) NOT NULL,
  "objectKey" varchar(500) NOT NULL UNIQUE,
  "url" text NOT NULL,
  "contentType" varchar(80) NOT NULL,
  "sizeBytes" integer NOT NULL,
  "status" varchar(16) DEFAULT 'active' NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_business_created_idx" ON "mediaAssets" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_purpose_status_idx" ON "mediaAssets" ("businessId", "purpose", "status");
