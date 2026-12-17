-- Recover the historical industry assignment from each version's
-- saved design configuration. Older versions predate the industrySlug field,
-- so their original industry is represented by designConfig.industryName.
UPDATE "siteTemplateVersions" AS version
SET "snapshot" = jsonb_set(
  version."snapshot",
  '{industrySlug}',
  to_jsonb(industry."slug"),
  true
)
FROM "industryDirectory" AS industry
WHERE version."snapshot" #>> '{designConfig,industryName}' IS NOT NULL
  AND lower(industry."name") = lower(version."snapshot" #>> '{designConfig,industryName}')
  AND version."snapshot"->>'industrySlug' IS DISTINCT FROM industry."slug";
