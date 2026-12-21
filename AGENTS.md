# NaijaShop repository guidance

## Stack

TypeScript modular monolith: React + Vite + Tailwind/Wouter client, Express + tRPC server, Drizzle ORM, PostgreSQL, Vitest and Playwright.

## Checks

```bash
pnpm check                 # TypeScript
pnpm test                  # Vitest
pnpm build                 # Vite client + Express bundle
pnpm db:migrate            # Apply drizzle/ migrations
node scripts/phase1-e2e.mjs # Full browser E2E (needs DATABASE_URL and Playwright)
node scripts/phase3-builder-e2e.mjs # Website builder and published storefront E2E
```

The Phase 1/2 suite audits all 2,120 published templates and takes roughly 15 minutes. Run it in the background and poll the log. Both suites start their own server on a free port; they share the database, so run them sequentially. Set `E2E_SCREENSHOTS=<dir>` to capture desktop, tablet and 390 × 844 screenshots.

## Database

- Migrations are ordered in `drizzle/` and tracked in `drizzle/meta/_journal.json`. Add a new numbered migration; never rewrite an applied one.
- `industryDirectory` is the industry source of truth; `siteTemplates` holds published template records; `siteTemplateVersions` holds recoverable snapshots.
- Template selection stores a published `templateSnapshot` in the merchant storefront config. Public storefronts render that snapshot so later template edits do not change existing websites.

## Storefront design continuity

- `shared/storefrontDesign.ts` is the single resolver from a template `designKey` plus industry art direction to hero layout, card layout, navigation, density, surface, type, signature section and a stable signature key.
- Page generation (`shared/storefrontContent.ts`), the builder canvas and the published storefront all render that design. Do not add a second place that maps templates to layouts.
- `StorefrontPageRenderer` exposes the recipe as `data-recipe`, `data-design-key`, `data-hero-layout`, `data-card-layout` and `data-design-signature`; use these in tests instead of matching copy.
- `server/storefrontDesign.test.ts` guards recipe distinctness and builder/storefront parity.

## Marketplace rules

- Template access tiers and required plans are enforced in `server/templateRouter.ts` and `server/subscriptions.ts`. Do not rely on client labels.
- Archived templates cannot be newly selected but must keep rendering for existing websites.
- Industry slugs are mutable; the FK uses `ON UPDATE CASCADE` and `refreshTemplatesForIndustry` rewrites template versions.
- Keep existing template visual identities. Visual differentiation is deferred.
