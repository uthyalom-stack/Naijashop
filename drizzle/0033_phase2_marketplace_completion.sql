-- Phase 2 completion: industry presentation metadata, template builder metadata and search indexes.
ALTER TABLE "industryDirectory" ADD COLUMN IF NOT EXISTS "description" text NOT NULL DEFAULT '';
ALTER TABLE "industryDirectory" ADD COLUMN IF NOT EXISTS "featured" boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "industry_directory_featured_idx" ON "industryDirectory" ("active", "featured", "sortOrder");

ALTER TABLE "siteTemplates" ADD COLUMN IF NOT EXISTS "supportedPages" jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "siteTemplates" ADD COLUMN IF NOT EXISTS "sampleContent" jsonb NOT NULL DEFAULT '{"heroTitle":"","heroSubtitle":"","ctaLabel":"","categories":[],"products":[],"sections":[]}'::jsonb;
ALTER TABLE "siteTemplates" ADD COLUMN IF NOT EXISTS "previewConfig" jsonb NOT NULL DEFAULT '{"viewports":["desktop","tablet","mobile"],"demoMode":true,"mobile":{"width":390,"height":844},"tablet":{"width":768,"height":1024}}'::jsonb;

CREATE INDEX IF NOT EXISTS "site_templates_name_lower_idx" ON "siteTemplates" (lower("name"));
CREATE INDEX IF NOT EXISTS "site_templates_status_updated_idx" ON "siteTemplates" ("status", "updatedAt" DESC);
CREATE INDEX IF NOT EXISTS "site_templates_features_gin_idx" ON "siteTemplates" USING gin ("supportedFeatures" jsonb_path_ops);
CREATE INDEX IF NOT EXISTS "industry_directory_subcategories_gin_idx" ON "industryDirectory" USING gin ("subcategories" jsonb_path_ops);

-- Allow administrator slug changes to propagate to existing template records safely.
ALTER TABLE "siteTemplates" DROP CONSTRAINT IF EXISTS "siteTemplates_industrySlug_fkey";
ALTER TABLE "siteTemplates" ADD CONSTRAINT "siteTemplates_industrySlug_fkey"
  FOREIGN KEY ("industrySlug") REFERENCES "industryDirectory"("slug") ON UPDATE CASCADE ON DELETE CASCADE;

UPDATE "industryDirectory"
SET "description" = 'Websites, templates and business tools for ' || lower("name") || ' businesses in Nigeria.'
WHERE "description" = '';

-- Featured industries are an administrator-controlled discovery collection.
UPDATE "industryDirectory"
SET "featured" = true
WHERE "slug" IN (
  'fashion','footwear','beauty','restaurant','real-estate','hotel',
  'photography','education','logistics','salon','furniture','electronics'
);

UPDATE "siteTemplates"
SET
  "supportedPages" = CASE
    WHEN "designConfig"->>'composition' = 'booking' THEN '["Home","Services","Bookings","About","Contact"]'::jsonb
    WHEN "designConfig"->>'composition' = 'portfolio' THEN '["Home","Work","About","Contact"]'::jsonb
    WHEN "designConfig"->>'composition' = 'listing' THEN '["Home","Listings","About","Contact"]'::jsonb
    WHEN "designConfig"->>'composition' = 'local' THEN '["Home","Services","About","Contact"]'::jsonb
    ELSE '["Home","Shop","About","Contact"]'::jsonb
  END,
  "sampleContent" = jsonb_build_object(
    'heroTitle', "name",
    'heroSubtitle', 'A complete starting point for this business category. Replace the sample content with your own.',
    'ctaLabel', CASE
      WHEN "designConfig"->>'composition' = 'booking' THEN 'Book an appointment'
      WHEN "designConfig"->>'composition' = 'trade' THEN 'Request a quote'
      WHEN "designConfig"->>'composition' = 'portfolio' THEN 'Start a project'
      ELSE 'Explore the collection'
    END,
    'categories', COALESCE("designConfig"->'modules', '["Featured","New arrivals","Popular"]'::jsonb),
    'products', '["The Signature Edit","Everyday Essential","The Weekend Selection"]'::jsonb,
    'sections', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'title', section,
        'body', 'Sample ' || lower(section) || ' content for this template. Edit this section in the website builder.'
      ))
      FROM jsonb_array_elements_text(COALESCE("designConfig"->'sections', '[]'::jsonb)) AS section
    ), '[]'::jsonb)
  ),
  "previewConfig" = '{"viewports":["desktop","tablet","mobile"],"demoMode":true,"mobile":{"width":390,"height":844},"tablet":{"width":768,"height":1024}}'::jsonb
WHERE "supportedPages" = '[]'::jsonb OR "sampleContent" = '{"heroTitle":"","heroSubtitle":"","ctaLabel":"","categories":[],"products":[],"sections":[]}'::jsonb;

-- Backfill the new fields into existing recoverable template versions.
UPDATE "siteTemplateVersions" version
SET "snapshot" = version."snapshot" || jsonb_build_object(
  'supportedPages', template."supportedPages",
  'sampleContent', template."sampleContent",
  'previewConfig', template."previewConfig"
)
FROM "siteTemplates" template
WHERE version."templateId" = template."id"
  AND NOT (version."snapshot" ? 'supportedPages');
