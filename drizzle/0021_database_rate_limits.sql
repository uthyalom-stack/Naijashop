CREATE TABLE IF NOT EXISTS "rateLimitBuckets" (
  "key" varchar(64) PRIMARY KEY NOT NULL,
  "count" integer DEFAULT 0 NOT NULL,
  "resetAt" timestamp with time zone NOT NULL,
  "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "rate_limit_buckets_reset_at_idx" ON "rateLimitBuckets" ("resetAt");
