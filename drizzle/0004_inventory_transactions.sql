CREATE TABLE "inventoryTransactions" (
  "id" serial PRIMARY KEY NOT NULL,
  "businessId" integer NOT NULL,
  "productId" integer,
  "orderId" integer,
  "actorUserId" integer,
  "productName" varchar(180) NOT NULL,
  "type" varchar(24) NOT NULL,
  "quantityChange" integer NOT NULL,
  "quantityBefore" integer NOT NULL,
  "quantityAfter" integer NOT NULL,
  "note" text NOT NULL,
  "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventoryTransactions_businessId_businesses_id_fk" FOREIGN KEY ("businessId") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventoryTransactions_productId_products_id_fk" FOREIGN KEY ("productId") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventoryTransactions_orderId_orders_id_fk" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventoryTransactions_actorUserId_users_id_fk" FOREIGN KEY ("actorUserId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventory_transactions_quantity_nonzero" CHECK ("quantityChange" <> 0);
--> statement-breakpoint
ALTER TABLE "inventoryTransactions" ADD CONSTRAINT "inventory_transactions_quantity_nonnegative" CHECK ("quantityBefore" >= 0 AND "quantityAfter" >= 0);
--> statement-breakpoint
CREATE INDEX "inventory_business_created_idx" ON "inventoryTransactions" USING btree ("businessId","createdAt");
--> statement-breakpoint
CREATE INDEX "inventory_product_created_idx" ON "inventoryTransactions" USING btree ("productId","createdAt");
--> statement-breakpoint
CREATE INDEX "inventory_order_idx" ON "inventoryTransactions" USING btree ("orderId");
