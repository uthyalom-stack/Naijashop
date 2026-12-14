import { boolean, decimal, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const businessStatusEnum = pgEnum("business_status", ["active", "suspended", "archived"]);
export const memberRoleEnum = pgEnum("business_member_role", ["admin", "manager", "staff", "viewer"]);
export const memberStatusEnum = pgEnum("business_member_status", ["invited", "active", "disabled"]);
export const productStatusEnum = pgEnum("product_status", ["draft", "active", "archived"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "confirmed", "processing", "fulfilled", "cancelled"]);
export const paymentStatusEnum = pgEnum("payment_status", ["unpaid", "pending", "paid", "refunded"]);
export const bookingStatusEnum = pgEnum("booking_status", ["requested", "confirmed", "completed", "cancelled", "no_show"]);
export const setupModeEnum = pgEnum("setup_mode", ["self_service", "assisted"]);
export const onboardingStatusEnum = pgEnum("onboarding_status", ["new", "reviewing", "approved", "rejected"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRoleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
});

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  ownerUserId: integer("ownerUserId").notNull().references(() => users.id, { onDelete: "restrict" }),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 96 }).notNull(),
  industryId: varchar("industryId", { length: 80 }).notNull(),
  businessType: varchar("businessType", { length: 120 }),
  status: businessStatusEnum("status").default("active").notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Africa/Lagos").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ slugUnique: uniqueIndex("businesses_slug_unique").on(t.slug), ownerIdx: index("businesses_owner_idx").on(t.ownerUserId) }));

export const businessMembers = pgTable("businessMembers", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: memberRoleEnum("role").default("staff").notNull(),
  status: memberStatusEnum("status").default("active").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ memberUnique: uniqueIndex("business_members_unique").on(t.businessId, t.userId), userIdx: index("business_members_user_idx").on(t.userId) }));

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  sku: varchar("sku", { length: 80 }),
  category: varchar("category", { length: 120 }),
  description: text("description"),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  stockQuantity: integer("stockQuantity").default(0).notNull(),
  status: productStatusEnum("status").default("active").notNull(),
  images: jsonb("images").$type<string[]>().notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("products_business_idx").on(t.businessId), skuUnique: uniqueIndex("products_business_sku_unique").on(t.businessId, t.sku) }));

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("customers_business_idx").on(t.businessId) }));

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  description: text("description"),
  durationMinutes: integer("durationMinutes").default(60).notNull(),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("services_business_idx").on(t.businessId) }));

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => customers.id, { onDelete: "set null" }),
  orderNumber: varchar("orderNumber", { length: 48 }).notNull(),
  status: orderStatusEnum("status").default("pending").notNull(),
  paymentStatus: paymentStatusEnum("paymentStatus").default("unpaid").notNull(),
  channel: varchar("channel", { length: 32 }).default("dashboard").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  deliveryFee: decimal("deliveryFee", { precision: 12, scale: 2 }).default("0.00").notNull(),
  total: decimal("total", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("orders_business_idx").on(t.businessId), numberUnique: uniqueIndex("orders_business_number_unique").on(t.businessId, t.orderNumber) }));

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => customers.id, { onDelete: "set null" }),
  serviceId: integer("serviceId").references(() => services.id, { onDelete: "set null" }),
  bookingNumber: varchar("bookingNumber", { length: 48 }).notNull(),
  status: bookingStatusEnum("status").default("requested").notNull(),
  startsAt: timestamp("startsAt", { withTimezone: true }).notNull(),
  endsAt: timestamp("endsAt", { withTimezone: true }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("bookings_business_idx").on(t.businessId), scheduleIdx: index("bookings_business_schedule_idx").on(t.businessId, t.startsAt), numberUnique: uniqueIndex("bookings_business_number_unique").on(t.businessId, t.bookingNumber) }));

export const onboardingRequests = pgTable("onboardingRequests", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  businessName: varchar("businessName", { length: 160 }).notNull(),
  industryId: varchar("industryId", { length: 80 }).notNull(),
  businessType: varchar("businessType", { length: 120 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  setupMode: setupModeEnum("setupMode").notNull(),
  status: onboardingStatusEnum("status").default("new").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ userIdx: index("onboarding_requests_user_idx").on(t.userId), statusIdx: index("onboarding_requests_status_idx").on(t.status) }));

export const auditLogs = pgTable("auditLogs", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").references(() => businesses.id, { onDelete: "cascade" }),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: varchar("entityId", { length: 80 }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ businessIdx: index("audit_business_created_idx").on(t.businessId, t.createdAt) }));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
