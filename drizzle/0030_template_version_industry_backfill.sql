-- Backfill industry assignment into historical template versions.
-- This is separate from the original Phase 2 migration so already-migrated
-- databases receive the version-history correction as well.
UPDATE "siteTemplateVersions" AS version
SET "snapshot" = jsonb_set(
  version."snapshot",
  '{industrySlug}',
  to_jsonb(template."industrySlug"),
  true
)
FROM "siteTemplates" AS template
WHERE version."templateId" = template."id"
  AND version."snapshot"->>'industrySlug' IS DISTINCT FROM template."industrySlug";
