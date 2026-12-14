ALTER TABLE "products" ADD COLUMN "weightGrams" integer DEFAULT 500 NOT NULL;
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "options" jsonb DEFAULT '[]'::jsonb NOT NULL;
