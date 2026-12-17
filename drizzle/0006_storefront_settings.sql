CREATE TABLE "storefrontSettings" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "draftConfig" jsonb NOT NULL,
  "publishedConfig" jsonb,
  "isPublished" boolean DEFAULT false NOT NULL,
  "publishedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "storefrontRevisions" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "revision" integer NOT NULL,
  "snapshot" jsonb NOT NULL,
  "createdByUserId" integer,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "storefrontSettings" ADD CONSTRAINT "storefrontSettings_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "storefrontRevisions" ADD CONSTRAINT "storefrontRevisions_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "storefrontRevisions" ADD CONSTRAINT "storefrontRevisions_createdByUserId_users_id_fk" FOREIGN KEY ("createdByUserId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "storefront_settings_business_unique" ON "storefrontSettings" USING btree ("businessId");
--> statement-breakpoint
CREATE UNIQUE INDEX "storefront_revisions_business_revision_unique" ON "storefrontRevisions" USING btree ("businessId","revision");
--> statement-breakpoint
CREATE INDEX "storefront_revisions_business_created_idx" ON "storefrontRevisions" USING btree ("businessId","createdAt");
