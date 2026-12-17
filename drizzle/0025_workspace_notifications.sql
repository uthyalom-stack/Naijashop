CREATE TABLE IF NOT EXISTS "notifications" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" varchar(180) NOT NULL,
  "body" varchar(500) NOT NULL,
  "href" varchar(255) DEFAULT '/merchant' NOT NULL,
  "readAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notifications_user_unread_idx" ON "notifications" ("userId", "readAt", "createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notifications_business_created_idx" ON "notifications" ("businessId", "createdAt");
