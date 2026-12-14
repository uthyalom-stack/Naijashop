CREATE TABLE "orderItems" (
  "id" serial PRIMARY KEY NOT NULL,
  "orderId" integer NOT NULL,
  "productId" integer,
  "productName" varchar(180) NOT NULL,
  "sku" varchar(80),
  "unitPrice" numeric(12, 2) NOT NULL,
  "quantity" integer NOT NULL,
  "lineTotal" numeric(14, 2) NOT NULL,
  "options" jsonb,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orderItems" ADD CONSTRAINT "orderItems_orderId_orders_id_fk" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "orderItems" ADD CONSTRAINT "orderItems_productId_products_id_fk" FOREIGN KEY ("productId") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "orderItems" USING btree ("orderId");
--> statement-breakpoint
CREATE INDEX "order_items_product_idx" ON "orderItems" USING btree ("productId");
--> statement-breakpoint
ALTER TABLE "orderItems" ADD CONSTRAINT "orderItems_quantity_positive" CHECK ("quantity" > 0);
