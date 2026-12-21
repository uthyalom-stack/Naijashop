import { boolean, decimal, index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";
import type { SiteTemplatePreviewConfig, SiteTemplateSampleContent, TemplateSnapshot } from "../shared/templateMetadata";
import type {
  StorefrontFooter, StorefrontHeader, StorefrontPageKind, StorefrontPageRecord, StorefrontSection, StorefrontSeo, StorefrontTheme, StorefrontDomain,
} from "../shared/storefrontContent";


export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  emailVerifiedAt: timestamp("emailVerifiedAt", { withTimezone: true }),
  accountStatus: varchar("accountStatus", { length: 24 }).default("active").notNull(),
  suspendedAt: timestamp("suspendedAt", { withTimezone: true }),
  suspensionReason: varchar("suspensionReason", { length: 500 }),
  sessionVersion: integer("sessionVersion").default(0).notNull(),
  mfaEnabled: boolean("mfaEnabled").default(false).notNull(),
  mfaSecretEncrypted: text("mfaSecretEncrypted"),
  mfaPendingSecretEncrypted: text("mfaPendingSecretEncrypted"),
  mfaRecoveryCodes: jsonb("mfaRecoveryCodes").$type<string[]>().default([]).notNull(),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 32 }).default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ emailUnique: uniqueIndex("users_email_unique").on(t.email), accountStatusIdx: index("users_account_status_idx").on(t.accountStatus) }));

export const industryDirectory = pgTable("industryDirectory", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description").default("").notNull(),
  groupName: varchar("groupName", { length: 48 }).notNull(),
  subcategories: jsonb("subcategories").$type<string[]>().default([]).notNull(),
  modules: jsonb("modules").$type<string[]>().default([]).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  active: boolean("active").default(true).notNull(),
  featured: boolean("featured").default(false).notNull(),
  isSystem: boolean("isSystem").default(false).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  activeSortIdx: index("industry_directory_active_sort_idx").on(t.active, t.sortOrder, t.name),
  featuredIdx: index("industry_directory_featured_idx").on(t.active, t.featured, t.sortOrder),
}));

export type SiteTemplateDesignConfig = {
  composition: "editorial" | "catalogue" | "bento" | "minimal" | "lookbook" | "booking" | "portfolio" | "local" | "trade" | "listing";
  hero: "image" | "split" | "banner" | "center" | "editorial";
  font: "serif" | "sans" | "display";
  density: "airy" | "balanced" | "dense";
  palette: string[];
  sections: string[];
  navigation: string;
  cardStyle: string;
  industryName: string;
  industryGroup: string;
  modules: string[];
  recipe?: string;
  artDirection?: {
    family: string;
    label: string;
    signature: string;
    signatureSection: string;
    conversion: string;
    imageryKey: string;
  };
};

export const siteTemplates = pgTable("siteTemplates", {
  id: varchar("id", { length: 160 }).primaryKey(),
  industrySlug: varchar("industrySlug", { length: 80 }).notNull().references(() => industryDirectory.slug, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  description: text("description").notNull(),
  style: varchar("style", { length: 80 }).notNull(),
  layout: varchar("layout", { length: 120 }).notNull(),
  designKey: varchar("designKey", { length: 80 }).notNull(),
  designConfig: jsonb("designConfig").$type<SiteTemplateDesignConfig>().default({ composition: "editorial", hero: "image", font: "serif", density: "airy", palette: [], sections: [], navigation: "minimal", cardStyle: "editorial", industryName: "", industryGroup: "", modules: [] }).notNull(),
  supportedPages: jsonb("supportedPages").$type<string[]>().default([]).notNull(),
  supportedFeatures: jsonb("supportedFeatures").$type<string[]>().default([]).notNull(),
  sampleContent: jsonb("sampleContent").$type<SiteTemplateSampleContent>().default({ heroTitle: "", heroSubtitle: "", ctaLabel: "", categories: [], products: [], sections: [] }).notNull(),
  previewConfig: jsonb("previewConfig").$type<SiteTemplatePreviewConfig>().default({ viewports: ["desktop", "tablet", "mobile"], demoMode: true, mobile: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 } }).notNull(),
  access: varchar("access", { length: 16 }).default("Free").notNull(),
  minPlan: varchar("minPlan", { length: 16 }).default("FREE").notNull(),
  featured: boolean("featured").default(false).notNull(),
  status: varchar("status", { length: 16 }).default("draft").notNull(),
  version: integer("version").default(1).notNull(),
  publishedVersion: integer("publishedVersion"),
  previewImage: varchar("previewImage", { length: 2048 }),
  sortOrder: integer("sortOrder").default(0).notNull(),
  publishedAt: timestamp("publishedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  industryStatusIdx: index("site_templates_industry_status_idx").on(t.industrySlug, t.status, t.sortOrder),
  featuredIdx: index("site_templates_featured_idx").on(t.status, t.featured, t.sortOrder),
}));

export const siteTemplateVersions = pgTable("siteTemplateVersions", {
  id: serial("id").primaryKey(),
  templateId: varchar("templateId", { length: 160 }).notNull().references(() => siteTemplates.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ versionUnique: uniqueIndex("site_template_versions_unique").on(t.templateId, t.version) }));

export const siteTemplateFavorites = pgTable("siteTemplateFavorites", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  templateId: varchar("templateId", { length: 160 }).notNull().references(() => siteTemplates.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  favoriteUnique: uniqueIndex("site_template_favorites_unique").on(t.userId, t.templateId),
  userIdx: index("site_template_favorites_user_idx").on(t.userId),
}));

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  ownerUserId: integer("ownerUserId").notNull().references(() => users.id, { onDelete: "restrict" }),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 96 }).notNull(),
  industryId: varchar("industryId", { length: 80 }).notNull(),
  businessType: varchar("businessType", { length: 120 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  address: varchar("address", { length: 255 }),
  city: varchar("city", { length: 120 }),
  state: varchar("state", { length: 120 }),
  description: text("description"),
  operatingInfo: jsonb("operatingInfo").$type<Record<string, unknown>>().default({}).notNull(),
  serviceLocations: jsonb("serviceLocations").$type<Array<{ name: string; address: string; city?: string; state?: string; phone?: string; active: boolean }>>().default([]).notNull(),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Africa/Lagos").notNull(),
  onboardingCompletedAt: timestamp("onboardingCompletedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ slugUnique: uniqueIndex("businesses_slug_unique").on(t.slug), ownerIdx: index("businesses_owner_idx").on(t.ownerUserId) }));

export const businessMembers = pgTable("businessMembers", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 24 }).default("staff").notNull(),
  permissions: jsonb("permissions").$type<Record<string, { read?: boolean; write?: boolean }>>().default({}).notNull(),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ memberUnique: uniqueIndex("business_members_unique").on(t.businessId, t.userId), userIdx: index("business_members_user_idx").on(t.userId) }));

export type ProductOptionGroup = { name: string; values: string[] };

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  sku: varchar("sku", { length: 80 }),
  category: varchar("category", { length: 120 }),
  description: text("description"),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  stockQuantity: integer("stockQuantity").default(0).notNull(),
  weightGrams: integer("weightGrams").default(500).notNull(),
  options: jsonb("options").$type<ProductOptionGroup[]>().default([]).notNull(),
  status: varchar("status", { length: 20 }).default("active").notNull(),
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
  status: varchar("status", { length: 24 }).default("pending").notNull(),
  paymentStatus: varchar("paymentStatus", { length: 20 }).default("unpaid").notNull(),
  channel: varchar("channel", { length: 32 }).default("dashboard").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  deliveryFee: decimal("deliveryFee", { precision: 12, scale: 2 }).default("0.00").notNull(),
  fulfillmentMethod: varchar("fulfillmentMethod", { length: 16 }).default("pickup").notNull(),
  shippingAddress: jsonb("shippingAddress").$type<{ recipientName: string; phone: string; email: string | null; address: string; city: string; state: string; postalCode: string; country: string } | null>(),
  deliveryInstructions: text("deliveryInstructions"),
  total: decimal("total", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("orders_business_idx").on(t.businessId), numberUnique: uniqueIndex("orders_business_number_unique").on(t.businessId, t.orderNumber) }));


export const orderItems = pgTable("orderItems", {
  id: serial("id").primaryKey(),
  orderId: integer("orderId").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("productId").references(() => products.id, { onDelete: "set null" }),
  productName: varchar("productName", { length: 180 }).notNull(),
  sku: varchar("sku", { length: 80 }),
  unitPrice: decimal("unitPrice", { precision: 12, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull(),
  weightGrams: integer("weightGrams").default(500).notNull(),
  lineTotal: decimal("lineTotal", { precision: 14, scale: 2 }).notNull(),
  options: jsonb("options").$type<Record<string, string>>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  orderIdx: index("order_items_order_idx").on(t.orderId),
  productIdx: index("order_items_product_idx").on(t.productId),
}));

export type StaffWorkingHours = Record<string, { start: string; end: string; closed?: boolean }>;

export const businessStaff = pgTable("businessStaff", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  role: varchar("role", { length: 80 }).default("staff").notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  specialties: jsonb("specialties").$type<string[]>().default([]).notNull(),
  workingHours: jsonb("workingHours").$type<StaffWorkingHours>().default({}).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("business_staff_business_idx").on(t.businessId) }));

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => customers.id, { onDelete: "set null" }),
  serviceId: integer("serviceId").references(() => services.id, { onDelete: "set null" }),
  staffId: integer("staffId").references(() => businessStaff.id, { onDelete: "set null" }),
  bookingNumber: varchar("bookingNumber", { length: 48 }).notNull(),
  status: varchar("status", { length: 20 }).default("requested").notNull(),
  startsAt: timestamp("startsAt", { withTimezone: true }).notNull(),
  endsAt: timestamp("endsAt", { withTimezone: true }).notNull(),
  contactName: varchar("contactName", { length: 160 }),
  contactPhone: varchar("contactPhone", { length: 32 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  source: varchar("source", { length: 24 }).default("dashboard").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessIdx: index("bookings_business_idx").on(t.businessId), scheduleIdx: index("bookings_business_schedule_idx").on(t.businessId, t.startsAt), staffScheduleIdx: index("bookings_staff_schedule_idx").on(t.staffId, t.startsAt), numberUnique: uniqueIndex("bookings_business_number_unique").on(t.businessId, t.bookingNumber) }));

export const businessRecords = pgTable("businessRecords", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  module: varchar("module", { length: 80 }).notNull(),
  recordType: varchar("recordType", { length: 80 }).notNull(),
  reference: varchar("reference", { length: 48 }),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 240 }),
  status: varchar("status", { length: 32 }).default("draft").notNull(),
  amount: decimal("amount", { precision: 14, scale: 2 }),
  startAt: timestamp("startAt", { withTimezone: true }),
  endAt: timestamp("endAt", { withTimezone: true }),
  data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessModuleIdx: index("business_records_module_idx").on(t.businessId, t.module),
  businessStatusIdx: index("business_records_status_idx").on(t.businessId, t.status),
  businessStartIdx: index("business_records_start_idx").on(t.businessId, t.startAt),
  referenceUnique: uniqueIndex("business_records_reference_unique").on(t.businessId, t.reference),
}));

export const onboardingRequests = pgTable("onboardingRequests", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  businessName: varchar("businessName", { length: 160 }).notNull(),
  industryId: varchar("industryId", { length: 80 }).notNull(),
  businessType: varchar("businessType", { length: 120 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  address: varchar("address", { length: 255 }),
  city: varchar("city", { length: 120 }),
  state: varchar("state", { length: 120 }),
  description: text("description"),
  operatingInfo: jsonb("operatingInfo").$type<Record<string, unknown>>().default({}).notNull(),
  serviceLocations: jsonb("serviceLocations").$type<Array<{ name: string; address: string; city?: string; state?: string; phone?: string; active: boolean }>>().default([]).notNull(),
  setupMode: varchar("setupMode", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).default("new").notNull(),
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


// Per-business usage ledger for tenant quotas, admin visibility and later cost reconciliation.
export const aiUsage = pgTable("aiUsage", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").references(() => users.id, { onDelete: "set null" }),
  feature: varchar("feature", { length: 48 }).notNull(),
  model: varchar("model", { length: 120 }).notNull(),
  inputTokens: integer("inputTokens").default(0).notNull(),
  outputTokens: integer("outputTokens").default(0).notNull(),
  totalTokens: integer("totalTokens").default(0).notNull(),
  units: integer("units").default(1).notNull(),
  estimatedCost: decimal("estimatedCost", { precision: 14, scale: 6 }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("ai_usage_business_created_idx").on(t.businessId, t.createdAt),
  userCreatedIdx: index("ai_usage_user_created_idx").on(t.userId, t.createdAt),
}));



export const subscriptionPlans = pgTable("subscriptionPlans", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description").notNull(),
  monthlyPrice: decimal("monthlyPrice", { precision: 12, scale: 2 }).default("0.00").notNull(),
  productLimit: integer("productLimit").default(15).notNull(),
  staffLimit: integer("staffLimit").default(1).notNull(),
  aiMonthlyTokenLimit: integer("aiMonthlyTokenLimit").default(20000).notNull(),
  whatsappEnabled: boolean("whatsappEnabled").default(false).notNull(),
  customDomain: boolean("customDomain").default(false).notNull(),
  features: jsonb("features").$type<string[]>().notNull(),
  active: boolean("active").default(true).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }).unique(),
  planId: integer("planId").notNull().references(() => subscriptionPlans.id, { onDelete: "restrict" }),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  currentPeriodStart: timestamp("currentPeriodStart", { withTimezone: true }).defaultNow().notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  statusIdx: index("subscriptions_status_idx").on(t.status),
}));

export const subscriptionRequests = pgTable("subscriptionRequests", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  requestedPlanId: integer("requestedPlanId").notNull().references(() => subscriptionPlans.id, { onDelete: "restrict" }),
  status: varchar("status", { length: 20 }).default("new").notNull(),
  note: text("note"),
  reviewedBy: integer("reviewedBy").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("subscription_requests_business_created_idx").on(t.businessId, t.createdAt),
  statusIdx: index("subscription_requests_status_idx").on(t.status),
}));


export const paymentAccounts = pgTable("paymentAccounts", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 24 }).notNull(),
  publicKey: varchar("publicKey", { length: 160 }).notNull(),
  encryptedSecret: text("encryptedSecret").notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessProviderUnique: uniqueIndex("payment_accounts_business_provider_unique").on(t.businessId, t.provider),
}));

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  orderId: integer("orderId").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 24 }).notNull(),
  reference: varchar("reference", { length: 120 }).notNull(),
  amount: decimal("amount", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  status: varchar("status", { length: 24 }).default("pending").notNull(),
  channel: varchar("channel", { length: 40 }),
  authorizationUrl: text("authorizationUrl"),
  paidAt: timestamp("paidAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  referenceUnique: uniqueIndex("payments_reference_unique").on(t.reference),
  businessCreatedIdx: index("payments_business_created_idx").on(t.businessId, t.createdAt),
  orderIdx: index("payments_order_idx").on(t.orderId),
}));

export const paymentEvents = pgTable("paymentEvents", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  paymentId: integer("paymentId").notNull().references(() => payments.id, { onDelete: "cascade" }),
  eventKey: varchar("eventKey", { length: 220 }).notNull(),
  eventType: varchar("eventType", { length: 80 }).notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  receivedAt: timestamp("receivedAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  eventKeyUnique: uniqueIndex("payment_events_event_key_unique").on(t.eventKey),
  paymentIdx: index("payment_events_payment_idx").on(t.paymentId, t.receivedAt),
}));



export const paymentRefunds = pgTable("paymentRefunds", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  paymentId: integer("paymentId").notNull().references(() => payments.id, { onDelete: "cascade" }),
  providerReference: varchar("providerReference", { length: 120 }).notNull(),
  amount: decimal("amount", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  status: varchar("status", { length: 24 }).default("pending").notNull(),
  reason: text("reason"),
  providerResponse: jsonb("providerResponse").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessCreatedIdx: index("payment_refunds_business_created_idx").on(t.businessId, t.createdAt),
  paymentIdx: index("payment_refunds_payment_idx").on(t.paymentId),
}));

export const inventoryTransactions = pgTable("inventoryTransactions", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  productId: integer("productId").references(() => products.id, { onDelete: "set null" }),
  orderId: integer("orderId").references(() => orders.id, { onDelete: "set null" }),
  actorUserId: integer("actorUserId").references(() => users.id, { onDelete: "set null" }),
  productName: varchar("productName", { length: 180 }).notNull(),
  type: varchar("type", { length: 24 }).notNull(),
  quantityChange: integer("quantityChange").notNull(),
  quantityBefore: integer("quantityBefore").notNull(),
  quantityAfter: integer("quantityAfter").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("inventory_business_created_idx").on(t.businessId, t.createdAt),
  productCreatedIdx: index("inventory_product_created_idx").on(t.productId, t.createdAt),
  orderIdx: index("inventory_order_idx").on(t.orderId),
}));


export type StorefrontConfig = {
  templateId?: string | null;
  templateVersion?: number | null;
  templateSnapshot?: TemplateSnapshot | null;
  pages?: string[];
  sections?: string[];
  hiddenSections?: string[];
  sectionStyles?: Record<string, string>;
  designRecipe?: string | null;
  fontFamily?: "serif" | "sans" | "display";
  heroLayout?: "split" | "center" | "image";
  showAnnouncement?: boolean;
  showProducts?: boolean;
  showAbout?: boolean;
  showContact?: boolean;
  ctaLabel?: string;
  footerNote?: string;
  description: string;
  heroTitle: string;
  heroSubtitle: string;
  announcement: string;
  primaryColor: string;
  accentColor: string;
  heroImageUrl: string | null;
  logoUrl: string | null;
  faviconUrl?: string | null;
  brandDescription?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  socialLinks?: Array<{ label: string; url: string }>;
  sectionImages?: Record<string, string>;
  galleryImages?: string[];
  imageFocalPoint?: string;
  navigationLinks?: Array<{ label: string; href: string }>;
  pagesContent?: Array<{ name: string; description: string; visible: boolean }>;
  sectionLayouts?: Record<string, string>;
  aboutTitle: string;
  aboutBody: string;
  theme?: StorefrontTheme;
  header?: StorefrontHeader;
  footer?: StorefrontFooter;
  seo?: StorefrontSeo;
  domain?: StorefrontDomain;
};

export const storefrontSettings = pgTable("storefrontSettings", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  draftConfig: jsonb("draftConfig").$type<StorefrontConfig>().notNull(),
  publishedConfig: jsonb("publishedConfig").$type<StorefrontConfig>(),
  publishedPages: jsonb("publishedPages").$type<StorefrontPageRecord[]>().default([]).notNull(),
  isPublished: boolean("isPublished").default(false).notNull(),
  publishedAt: timestamp("publishedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({ businessUnique: uniqueIndex("storefront_settings_business_unique").on(t.businessId) }));

export const storefrontRevisions = pgTable("storefrontRevisions", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  revision: integer("revision").notNull(),
  snapshot: jsonb("snapshot").$type<StorefrontConfig>().notNull(),
  pagesSnapshot: jsonb("pagesSnapshot").$type<StorefrontPageRecord[]>().default([]).notNull(),
  createdByUserId: integer("createdByUserId").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessRevisionUnique: uniqueIndex("storefront_revisions_business_revision_unique").on(t.businessId, t.revision),
  businessCreatedIdx: index("storefront_revisions_business_created_idx").on(t.businessId, t.createdAt),
}));

export const storefrontPages = pgTable("storefrontPages", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  slug: varchar("slug", { length: 60 }).notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  navLabel: varchar("navLabel", { length: 40 }).notNull(),
  kind: varchar("kind", { length: 24 }).$type<StorefrontPageKind>().default("custom").notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  visible: boolean("visible").default(true).notNull(),
  isHome: boolean("isHome").default(false).notNull(),
  seoTitle: varchar("seoTitle", { length: 120 }).default("").notNull(),
  seoDescription: varchar("seoDescription", { length: 320 }).default("").notNull(),
  sections: jsonb("sections").$type<StorefrontSection[]>().default([]).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessSlugUnique: uniqueIndex("storefront_pages_business_slug_unique").on(t.businessId, t.slug),
  businessOrderIdx: index("storefront_pages_business_order_idx").on(t.businessId, t.sortOrder),
}));

export const storefrontDomains = pgTable("storefrontDomains", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }).unique(),
  subdomain: varchar("subdomain", { length: 60 }).default("").notNull(),
  customDomain: varchar("customDomain", { length: 180 }).default("").notNull(),
  verificationToken: varchar("verificationToken", { length: 120 }).default("").notNull(),
  status: varchar("status", { length: 20 }).default("none").notNull(),
  lastCheckedAt: timestamp("lastCheckedAt", { withTimezone: true }),
  verifiedAt: timestamp("verifiedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  customDomainIdx: index("storefront_domains_custom_idx").on(t.customDomain),
  subdomainIdx: index("storefront_domains_subdomain_idx").on(t.subdomain),
}));

export const storefrontEnquiries = pgTable("storefrontEnquiries", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  pageSlug: varchar("pageSlug", { length: 60 }).default("home").notNull(),
  type: varchar("type", { length: 24 }).default("contact").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  message: text("message").notNull(),
  status: varchar("status", { length: 20 }).default("new").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("storefront_enquiries_business_created_idx").on(t.businessId, t.createdAt),
  statusIdx: index("storefront_enquiries_status_idx").on(t.businessId, t.status),
}));



export const shipments = pgTable("shipments", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  orderId: integer("orderId").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 24 }).default("shipbubble").notNull(),
  providerOrderId: varchar("providerOrderId", { length: 120 }),
  trackingCode: varchar("trackingCode", { length: 120 }),
  trackingUrl: text("trackingUrl"),
  courierName: varchar("courierName", { length: 120 }),
  status: varchar("status", { length: 32 }).default("quoted").notNull(),
  requestToken: varchar("requestToken", { length: 180 }),
  courierId: varchar("courierId", { length: 80 }),
  serviceCode: varchar("serviceCode", { length: 80 }),
  shippingFee: decimal("shippingFee", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }).default("NGN").notNull(),
  waybillUrl: text("waybillUrl"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessCreatedIdx: index("shipments_business_created_idx").on(t.businessId, t.createdAt),
  orderIdx: index("shipments_order_idx").on(t.orderId),
  providerOrderUnique: uniqueIndex("shipments_provider_order_unique").on(t.providerOrderId),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Business = typeof businesses.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Booking = typeof bookings.$inferSelect;



export const aiConversations = pgTable("aiConversations", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessUpdatedIdx: index("ai_conversations_business_updated_idx").on(t.businessId, t.updatedAt),
  userIdx: index("ai_conversations_user_idx").on(t.userId),
}));

export const aiConversationMessages = pgTable("aiConversationMessages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversationId").notNull().references(() => aiConversations.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 16 }).notNull(),
  content: text("content").notNull(),
  sources: jsonb("sources").$type<string[]>(),
  inputTokens: integer("inputTokens").default(0).notNull(),
  outputTokens: integer("outputTokens").default(0).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  conversationCreatedIdx: index("ai_conversation_messages_created_idx").on(t.conversationId, t.createdAt),
}));

export const communicationAccounts = pgTable("communicationAccounts", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }).unique(),
  whatsappPhoneNumberId: varchar("whatsappPhoneNumberId", { length: 100 }),
  whatsappBusinessAccountId: varchar("whatsappBusinessAccountId", { length: 100 }),
  whatsappAccessTokenEncrypted: text("whatsappAccessTokenEncrypted"),
  whatsappVerifyTokenEncrypted: text("whatsappVerifyTokenEncrypted"),
  whatsappEnabled: boolean("whatsappEnabled").default(false).notNull(),
  whatsappAutoReplyEnabled: boolean("whatsappAutoReplyEnabled").default(false).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
});

export const customerMessages = pgTable("customerMessages", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => customers.id, { onDelete: "set null" }),
  channel: varchar("channel", { length: 16 }).notNull(),
  direction: varchar("direction", { length: 12 }).notNull(),
  recipient: varchar("recipient", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 240 }),
  content: text("content").notNull(),
  providerMessageId: varchar("providerMessageId", { length: 180 }),
  status: varchar("status", { length: 24 }).default("queued").notNull(),
  error: text("error"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("customer_messages_business_created_idx").on(t.businessId, t.createdAt),
  customerIdx: index("customer_messages_customer_idx").on(t.customerId, t.createdAt),
}));


export const supportTickets = pgTable("supportTickets", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  createdByUserId: integer("createdByUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
  subject: varchar("subject", { length: 180 }).notNull(),
  message: text("message").notNull(),
  priority: varchar("priority", { length: 16 }).default("normal").notNull(),
  status: varchar("status", { length: 20 }).default("open").notNull(),
  adminReply: text("adminReply"),
  assignedToUserId: integer("assignedToUserId").references(() => users.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolvedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessCreatedIdx: index("support_tickets_business_created_idx").on(t.businessId, t.createdAt),
  statusCreatedIdx: index("support_tickets_status_created_idx").on(t.status, t.createdAt),
}));


export const businessInvitations = pgTable("businessInvitations", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  invitedEmail: varchar("invitedEmail", { length: 320 }).notNull(),
  role: varchar("role", { length: 24 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  invitedByUserId: integer("invitedByUserId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("acceptedAt", { withTimezone: true }),
  revokedAt: timestamp("revokedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  businessCreatedIdx: index("business_invitations_business_created_idx").on(t.businessId, t.createdAt),
  emailStatusIdx: index("business_invitations_email_idx").on(t.businessId, t.invitedEmail, t.expiresAt),
}));


export const accountTokens = pgTable("accountTokens", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 32 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  email: varchar("email", { length: 320 }),
  expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
  usedAt: timestamp("usedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  userTypeCreatedIdx: index("account_tokens_user_type_created_idx").on(t.userId, t.type, t.createdAt),
  expiryIdx: index("account_tokens_expiry_idx").on(t.expiresAt),
}));


export const mediaAssets = pgTable("mediaAssets", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  uploadedByUserId: integer("uploadedByUserId").references(() => users.id, { onDelete: "set null" }),
  purpose: varchar("purpose", { length: 24 }).notNull(),
  fileName: varchar("fileName", { length: 180 }).notNull(),
  objectKey: varchar("objectKey", { length: 500 }).notNull().unique(),
  url: text("url").notNull(),
  contentType: varchar("contentType", { length: 80 }).notNull(),
  sizeBytes: integer("sizeBytes").notNull(),
  status: varchar("status", { length: 16 }).default("active").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
}, t => ({
  businessCreatedIdx: index("media_assets_business_created_idx").on(t.businessId, t.createdAt),
  purposeStatusIdx: index("media_assets_purpose_status_idx").on(t.businessId, t.purpose, t.status),
}));


export const onboardingDrafts = pgTable("onboardingDrafts", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  businessName: varchar("businessName", { length: 160 }),
  industryId: varchar("industryId", { length: 80 }),
  businessType: varchar("businessType", { length: 120 }),
  contactEmail: varchar("contactEmail", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  address: varchar("address", { length: 255 }),
  city: varchar("city", { length: 120 }),
  state: varchar("state", { length: 120 }),
  description: text("description"),
  operatingInfo: jsonb("operatingInfo").$type<Record<string, unknown>>().default({}).notNull(),
  serviceLocations: jsonb("serviceLocations").$type<Array<{ name: string; address: string; city?: string; state?: string; phone?: string; active: boolean }>>().default([]).notNull(),
  setupMode: varchar("setupMode", { length: 24 }).default("self_service").notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date()),
});


export const rateLimitBuckets = pgTable("rateLimitBuckets", {
  key: varchar("key", { length: 64 }).primaryKey(),
  count: integer("count").default(0).notNull(),
  resetAt: timestamp("resetAt", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({ resetAtIdx: index("rate_limit_buckets_reset_at_idx").on(t.resetAt) }));


export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  businessId: integer("businessId").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  body: varchar("body", { length: 500 }).notNull(),
  href: varchar("href", { length: 255 }).default("/merchant").notNull(),
  readAt: timestamp("readAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, t => ({
  userUnreadIdx: index("notifications_user_unread_idx").on(t.userId, t.readAt, t.createdAt),
  businessCreatedIdx: index("notifications_business_created_idx").on(t.businessId, t.createdAt),
}));
