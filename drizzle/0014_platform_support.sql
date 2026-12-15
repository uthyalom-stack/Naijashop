CREATE TABLE IF NOT EXISTS "supportTickets" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "createdByUserId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "subject" varchar(180) NOT NULL,
  "message" text NOT NULL,
  "priority" varchar(16) DEFAULT 'normal' NOT NULL,
  "status" varchar(20) DEFAULT 'open' NOT NULL,
  "adminReply" text,
  "assignedToUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "resolvedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "support_tickets_business_created_idx" ON "supportTickets" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "support_tickets_status_created_idx" ON "supportTickets" ("status", "createdAt");
