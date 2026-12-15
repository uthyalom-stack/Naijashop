CREATE TABLE "paymentRefunds" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "paymentId" integer NOT NULL REFERENCES "payments"("id") ON DELETE CASCADE,
  "providerReference" varchar(120) NOT NULL,
  "amount" numeric(14,2) NOT NULL,
  "currency" varchar(3) DEFAULT 'NGN' NOT NULL,
  "status" varchar(24) DEFAULT 'pending' NOT NULL,
  "reason" text,
  "providerResponse" jsonb,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "payment_refunds_business_created_idx" ON "paymentRefunds" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX "payment_refunds_payment_idx" ON "paymentRefunds" ("paymentId");
