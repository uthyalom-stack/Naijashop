CREATE TABLE IF NOT EXISTS "businessStaff" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "name" varchar(160) NOT NULL,
  "role" varchar(80) DEFAULT 'staff' NOT NULL,
  "email" varchar(320),
  "phone" varchar(32),
  "specialties" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "workingHours" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "businessRecords" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "module" varchar(80) NOT NULL,
  "recordType" varchar(80) NOT NULL,
  "reference" varchar(48),
  "title" varchar(200) NOT NULL,
  "subtitle" varchar(240),
  "status" varchar(32) DEFAULT 'draft' NOT NULL,
  "amount" numeric(14, 2),
  "startAt" timestamp with time zone,
  "endAt" timestamp with time zone,
  "data" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "createdByUserId" integer,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "staffId" integer;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "contactName" varchar(160);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "contactPhone" varchar(32);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "contactEmail" varchar(320);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "source" varchar(24) DEFAULT 'dashboard' NOT NULL;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "businessStaff" ADD CONSTRAINT "businessStaff_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "businessRecords" ADD CONSTRAINT "businessRecords_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "businessRecords" ADD CONSTRAINT "businessRecords_createdByUserId_users_id_fk" FOREIGN KEY ("createdByUserId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "bookings" ADD CONSTRAINT "bookings_staffId_businessStaff_id_fk" FOREIGN KEY ("staffId") REFERENCES "public"."businessStaff"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_staff_business_idx" ON "businessStaff" USING btree ("businessId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_records_module_idx" ON "businessRecords" USING btree ("businessId","module");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_records_status_idx" ON "businessRecords" USING btree ("businessId","status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_records_start_idx" ON "businessRecords" USING btree ("businessId","startAt");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "business_records_reference_unique" ON "businessRecords" USING btree ("businessId","reference");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bookings_staff_schedule_idx" ON "bookings" USING btree ("staffId","startsAt");
