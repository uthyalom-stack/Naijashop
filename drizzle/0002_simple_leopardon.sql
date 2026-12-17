CREATE TABLE "aiUsage" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessId" integer NOT NULL,
	"userId" integer,
	"feature" varchar(48) NOT NULL,
	"model" varchar(120) NOT NULL,
	"inputTokens" integer DEFAULT 0 NOT NULL,
	"outputTokens" integer DEFAULT 0 NOT NULL,
	"totalTokens" integer DEFAULT 0 NOT NULL,
	"units" integer DEFAULT 1 NOT NULL,
	"estimatedCost" numeric(14, 6),
	"metadata" jsonb,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aiUsage" ADD CONSTRAINT "aiUsage_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aiUsage" ADD CONSTRAINT "aiUsage_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_business_created_idx" ON "aiUsage" USING btree ("businessId","createdAt");--> statement-breakpoint
CREATE INDEX "ai_usage_user_created_idx" ON "aiUsage" USING btree ("userId","createdAt");