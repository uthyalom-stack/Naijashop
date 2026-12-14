ALTER TABLE "products" ADD COLUMN "weightGrams" integer DEFAULT 500 NOT NULL;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_weight_positive" CHECK ("weightGrams" > 0);
--> statement-breakpoint
ALTER TABLE "orderItems" ADD COLUMN "weightGrams" integer DEFAULT 500 NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fulfillmentMethod" varchar(16) DEFAULT 'pickup' NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shippingAddress" jsonb;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "deliveryInstructions" text;
