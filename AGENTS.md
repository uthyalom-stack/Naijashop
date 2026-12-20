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
```

The browser suite audits all 2,120 published templates and takes roughly 15 minutes. Run it in the background and poll the log.

## Database

- Migrations are ordered in `drizzle/` and tracked in `drizzle/meta/_journal.json`. Add a new numbered migration; never rewrite an applied one.
- `industryDirectory` is the industry source of truth; `siteTemplates` holds published template records; `siteTemplateVersions` holds recoverable snapshots.
- Template selection stores a published `templateSnapshot` in the merchant storefront config. Public storefronts render that snapshot so later template edits do not change existing websites.

## Marketplace rules

- Template access tiers and required plans are enforced in `server/templateRouter.ts` and `server/subscriptions.ts`. Do not rely on client labels.
- Archived templates cannot be newly selected but must keep rendering for existing websites.
- Industry slugs are mutable; the FK uses `ON UPDATE CASCADE` and `refreshTemplatesForIndustry` rewrites template versions.
- Keep existing template visual identities. Visual differentiation is deferred.
