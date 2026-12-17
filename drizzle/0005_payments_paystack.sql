CREATE TABLE "paymentAccounts" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "provider" varchar(24) NOT NULL,
  "publicKey" varchar(160) NOT NULL,
  "encryptedSecret" text NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "orderId" integer NOT NULL,
  "provider" varchar(24) NOT NULL,
  "reference" varchar(120) NOT NULL,
  "amount" numeric(14, 2) NOT NULL,
  "currency" varchar(3) DEFAULT 'NGN' NOT NULL,
  "status" varchar(24) DEFAULT 'pending' NOT NULL,
  "channel" varchar(40),
  "authorizationUrl" text,
  "paidAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paymentEvents" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "paymentId" integer NOT NULL,
  "eventKey" varchar(220) NOT NULL,
  "eventType" varchar(80) NOT NULL,
  "payload" jsonb NOT NULL,
  "receivedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "paymentAccounts" ADD CONSTRAINT "paymentAccounts_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_orderId_orders_id_fk" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "paymentEvents" ADD CONSTRAINT "paymentEvents_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "paymentEvents" ADD CONSTRAINT "paymentEvents_paymentId_payments_id_fk" FOREIGN KEY ("paymentId") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "payment_accounts_business_provider_unique" ON "paymentAccounts" USING btree ("businessId","provider");
--> statement-breakpoint
CREATE UNIQUE INDEX "payments_reference_unique" ON "payments" USING btree ("reference");
--> statement-breakpoint
CREATE INDEX "payments_business_created_idx" ON "payments" USING btree ("businessId","createdAt");
--> statement-breakpoint
CREATE INDEX "payments_order_idx" ON "payments" USING btree ("orderId");
--> statement-breakpoint
CREATE UNIQUE INDEX "payment_events_event_key_unique" ON "paymentEvents" USING btree ("eventKey");
--> statement-breakpoint
CREATE INDEX "payment_events_payment_idx" ON "paymentEvents" USING btree ("paymentId","receivedAt");
