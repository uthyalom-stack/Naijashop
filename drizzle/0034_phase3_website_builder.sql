-- Phase 3: multi-page website builder, section content, domains and enquiries.
ALTER TABLE "storefrontSettings" ADD COLUMN IF NOT EXISTS "publishedPages" jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "storefrontRevisions" ADD COLUMN IF NOT EXISTS "pagesSnapshot" jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS "storefrontPages" (
  "id" serial PRIMARY KEY,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "slug" varchar(60) NOT NULL,
  "title" varchar(120) NOT NULL,
  "navLabel" varchar(40) NOT NULL,
  "kind" varchar(24) NOT NULL DEFAULT 'custom',
  "sortOrder" integer NOT NULL DEFAULT 0,
  "visible" boolean NOT NULL DEFAULT true,
  "isHome" boolean NOT NULL DEFAULT false,
  "seoTitle" varchar(120) NOT NULL DEFAULT '',
  "seoDescription" varchar(320) NOT NULL DEFAULT '',
  "sections" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_pages_business_slug_unique" ON "storefrontPages" ("businessId", "slug");
CREATE INDEX IF NOT EXISTS "storefront_pages_business_order_idx" ON "storefrontPages" ("businessId", "sortOrder");
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_pages_business_home_unique" ON "storefrontPages" ("businessId") WHERE "isHome" = true;

CREATE TABLE IF NOT EXISTS "storefrontDomains" (
  "id" serial PRIMARY KEY,
  "businessId" integer NOT NULL UNIQUE REFERENCES "businesses"("id") ON DELETE CASCADE,
  "subdomain" varchar(60) NOT NULL DEFAULT '',
  "customDomain" varchar(180) NOT NULL DEFAULT '',
  "verificationToken" varchar(120) NOT NULL DEFAULT '',
  "status" varchar(20) NOT NULL DEFAULT 'none',
  "lastCheckedAt" timestamptz,
  "verifiedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "storefront_domains_custom_idx" ON "storefrontDomains" ("customDomain");
CREATE INDEX IF NOT EXISTS "storefront_domains_subdomain_idx" ON "storefrontDomains" ("subdomain");
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_domains_custom_unique" ON "storefrontDomains" ("customDomain") WHERE "customDomain" <> '';
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_domains_subdomain_unique" ON "storefrontDomains" ("subdomain") WHERE "subdomain" <> '';

CREATE TABLE IF NOT EXISTS "storefrontEnquiries" (
  "id" serial PRIMARY KEY,
  "businessId" integer NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "pageSlug" varchar(60) NOT NULL DEFAULT 'home',
  "type" varchar(24) NOT NULL DEFAULT 'contact',
  "name" varchar(160) NOT NULL,
  "email" varchar(320),
  "phone" varchar(32),
  "message" text NOT NULL,
  "status" varchar(20) NOT NULL DEFAULT 'new',
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "storefront_enquiries_business_created_idx" ON "storefrontEnquiries" ("businessId", "createdAt");
CREATE INDEX IF NOT EXISTS "storefront_enquiries_status_idx" ON "storefrontEnquiries" ("businessId", "status");
