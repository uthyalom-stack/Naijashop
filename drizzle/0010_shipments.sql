CREATE TABLE "shipments" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "orderId" integer NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "provider" varchar(24) DEFAULT 'shipbubble' NOT NULL,
  "providerOrderId" varchar(120),
  "trackingCode" varchar(120),
  "trackingUrl" text,
  "courierName" varchar(120),
  "status" varchar(32) DEFAULT 'quoted' NOT NULL,
  "requestToken" varchar(180),
  "courierId" varchar(80),
  "serviceCode" varchar(80),
  "shippingFee" numeric(12,2),
  "currency" varchar(3) DEFAULT 'NGN' NOT NULL,
  "waybillUrl" text,
  "metadata" jsonb,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "shipments_provider_order_unique" ON "shipments" ("providerOrderId");
--> statement-breakpoint
CREATE INDEX "shipments_business_created_idx" ON "shipments" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX "shipments_order_idx" ON "shipments" ("orderId");
