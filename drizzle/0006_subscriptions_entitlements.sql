CREATE TABLE "subscriptionPlans" (
  "id" serial PRIMARY KEY NOT NULL,
  "code" varchar(20) NOT NULL UNIQUE,
  "name" varchar(80) NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "monthlyPrice" numeric(12, 2) DEFAULT '0.00' NOT NULL,
  "productLimit" integer DEFAULT 15 NOT NULL,
  "staffLimit" integer DEFAULT 1 NOT NULL,
  "aiMonthlyTokenLimit" integer DEFAULT 20000 NOT NULL,
  "whatsappEnabled" boolean DEFAULT false NOT NULL,
  "customDomain" boolean DEFAULT false NOT NULL,
  "features" jsonb NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "sortOrder" integer DEFAULT 0 NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL UNIQUE,
  "planId" integer NOT NULL,
  "status" varchar(20) DEFAULT 'active' NOT NULL,
  "currentPeriodStart" timestamp with time zone DEFAULT now() NOT NULL,
  "currentPeriodEnd" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptionRequests" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "userId" integer NOT NULL,
  "requestedPlanId" integer NOT NULL,
  "status" varchar(20) DEFAULT 'new' NOT NULL,
  "note" text,
  "reviewedBy" integer,
  "reviewedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_planId_subscriptionPlans_id_fk" FOREIGN KEY ("planId") REFERENCES "public"."subscriptionPlans"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptionRequests" ADD CONSTRAINT "subscriptionRequests_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptionRequests" ADD CONSTRAINT "subscriptionRequests_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptionRequests" ADD CONSTRAINT "subscriptionRequests_requestedPlanId_subscriptionPlans_id_fk" FOREIGN KEY ("requestedPlanId") REFERENCES "public"."subscriptionPlans"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptionRequests" ADD CONSTRAINT "subscriptionRequests_reviewedBy_users_id_fk" FOREIGN KEY ("reviewedBy") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "subscriptions_status_idx" ON "subscriptions" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "subscription_requests_business_created_idx" ON "subscriptionRequests" USING btree ("businessId","createdAt");
--> statement-breakpoint
CREATE INDEX "subscription_requests_status_idx" ON "subscriptionRequests" USING btree ("status");
--> statement-breakpoint
INSERT INTO "subscriptionPlans" ("code","name","description","monthlyPrice","productLimit","staffLimit","aiMonthlyTokenLimit","whatsappEnabled","customDomain","features","active","sortOrder") VALUES
  ('FREE','Free','A simple starting point for a new business.',0,15,1,20000,false,false,'["15 products","Platform subdomain","Basic storefront","Basic order management"]'::jsonb,true,0),
  ('STARTER','Starter','For shops building consistent order and stock workflows.',9500,100,3,100000,false,false,'["100 products","Inventory + orders","Basic analytics","More customization"]'::jsonb,true,1),
  ('GROWTH','Growth','For growing teams that need more reach and control.',19500,250,10,300000,true,true,'["250 products","Custom domain","Advanced analytics","WhatsApp add-on ready"]'::jsonb,true,2),
  ('PRO','Pro','For established operators and multi-person teams.',39500,1000,25,1000000,true,true,'["1,000 products","Staff management","Automation","Priority support"]'::jsonb,true,3),
  ('BUSINESS','Business','For complex operations and higher-volume businesses.',85000,5000,100,3000000,true,true,'["5,000 products","Multiple locations","Advanced permissions","Priority assistance"]'::jsonb,true,4)
ON CONFLICT ("code") DO NOTHING;
--> statement-breakpoint
INSERT INTO "subscriptions" ("businessId","planId","status")
SELECT b."id", p."id", 'active' FROM "businesses" b CROSS JOIN "subscriptionPlans" p
WHERE p."code" = 'FREE' ON CONFLICT ("businessId") DO NOTHING;
