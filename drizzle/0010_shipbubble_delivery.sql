CREATE TABLE "deliveryAccounts" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "provider" varchar(24) DEFAULT 'shipbubble' NOT NULL,
  "encryptedApiKey" text NOT NULL,
  "mode" varchar(12) NOT NULL,
  "senderAddress" jsonb NOT NULL,
  "packageCategoryId" integer NOT NULL,
  "packageDimension" jsonb NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deliveryAddresses" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "addressHash" varchar(64) NOT NULL,
  "addressCode" integer NOT NULL,
  "details" jsonb NOT NULL,
  "validatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deliveryQuotes" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "orderId" integer,
  "requestToken" varchar(256) NOT NULL,
  "receiverAddressCode" integer NOT NULL,
  "shippingAddress" jsonb NOT NULL,
  "courierId" varchar(80) NOT NULL,
  "serviceCode" varchar(80) NOT NULL,
  "courierName" varchar(140) NOT NULL,
  "serviceType" varchar(16) NOT NULL,
  "rateCardAmount" numeric(12,2) NOT NULL,
  "walletAmount" numeric(12,2) NOT NULL,
  "currency" varchar(3) DEFAULT 'NGN' NOT NULL,
  "pickupEta" text,
  "deliveryEta" text,
  "trackingLevel" integer,
  "packageWeightGrams" integer NOT NULL,
  "expiresAt" timestamp with time zone NOT NULL,
  "status" varchar(16) DEFAULT 'offered' NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipments" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "orderId" integer NOT NULL,
  "quoteId" integer NOT NULL,
  "providerOrderId" varchar(80) NOT NULL,
  "courierName" varchar(140) NOT NULL,
  "trackingCode" varchar(120),
  "trackingUrl" text,
  "waybillUrl" text,
  "status" varchar(24) DEFAULT 'pending' NOT NULL,
  "shippingFee" numeric(12,2) NOT NULL,
  "events" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "lastSyncedAt" timestamp with time zone,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "deliveryAccounts" ADD CONSTRAINT "deliveryAccounts_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "deliveryAddresses" ADD CONSTRAINT "deliveryAddresses_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "deliveryQuotes" ADD CONSTRAINT "deliveryQuotes_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "deliveryQuotes" ADD CONSTRAINT "deliveryQuotes_orderId_orders_id_fk" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_orderId_orders_id_fk" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_quoteId_deliveryQuotes_id_fk" FOREIGN KEY ("quoteId") REFERENCES "public"."deliveryQuotes"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "delivery_accounts_business_unique" ON "deliveryAccounts" USING btree ("businessId");
--> statement-breakpoint
CREATE UNIQUE INDEX "delivery_addresses_business_hash_unique" ON "deliveryAddresses" USING btree ("businessId","addressHash");
--> statement-breakpoint
CREATE INDEX "delivery_quotes_business_created_idx" ON "deliveryQuotes" USING btree ("businessId","createdAt");
--> statement-breakpoint
CREATE INDEX "delivery_quotes_order_idx" ON "deliveryQuotes" USING btree ("orderId");
--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_order_unique" ON "shipments" USING btree ("orderId");
--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_provider_order_unique" ON "shipments" USING btree ("providerOrderId");
--> statement-breakpoint
CREATE INDEX "shipments_business_created_idx" ON "shipments" USING btree ("businessId","createdAt");
