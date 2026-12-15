CREATE TABLE "aiConversations" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" varchar(180) NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_conversations_business_updated_idx" ON "aiConversations" ("businessId", "updatedAt");
--> statement-breakpoint
CREATE INDEX "ai_conversations_user_idx" ON "aiConversations" ("userId");
--> statement-breakpoint
CREATE TABLE "aiConversationMessages" (
  "id" serial PRIMARY KEY NOT NULL,
  "conversationId" integer NOT NULL REFERENCES "aiConversations"("id") ON DELETE CASCADE,
  "role" varchar(16) NOT NULL,
  "content" text NOT NULL,
  "sources" jsonb,
  "inputTokens" integer DEFAULT 0 NOT NULL,
  "outputTokens" integer DEFAULT 0 NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_conversation_messages_created_idx" ON "aiConversationMessages" ("conversationId", "createdAt");
--> statement-breakpoint
CREATE TABLE "communicationAccounts" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL UNIQUE REFERENCES "businesses"("id") ON DELETE CASCADE,
  "whatsappPhoneNumberId" varchar(100),
  "whatsappBusinessAccountId" varchar(100),
  "whatsappAccessTokenEncrypted" text,
  "whatsappVerifyTokenEncrypted" text,
  "whatsappEnabled" boolean DEFAULT false NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customerMessages" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "customerId" integer REFERENCES "customers"("id") ON DELETE SET NULL,
  "channel" varchar(16) NOT NULL,
  "direction" varchar(12) NOT NULL,
  "recipient" varchar(320) NOT NULL,
  "subject" varchar(240),
  "content" text NOT NULL,
  "providerMessageId" varchar(180),
  "status" varchar(24) DEFAULT 'queued' NOT NULL,
  "error" text,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "customer_messages_business_created_idx" ON "customerMessages" ("businessId", "createdAt");
--> statement-breakpoint
CREATE INDEX "customer_messages_customer_idx" ON "customerMessages" ("customerId", "createdAt");
