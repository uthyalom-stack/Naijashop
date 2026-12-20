# NaijaShop architecture

## Product shape
NaijaShop is a Nigeria-first, multi-industry business operating system. The first release is a modular monolith: a React + TypeScript client served by the Express runtime, with tRPC procedures and Drizzle-backed persistence. The application uses PostgreSQL through Drizzle ORM. The earlier Manus export is a design reference only. Demo-mode records remain isolated from merchant data; localStorage is limited to guest favourites and builder draft convenience, while authenticated favourites, entitlements and storefront records are server-backed.

## Core modules

- Public marketing site: home, pricing, templates, how it works, support and assisted onboarding CTA.
- Searchable onboarding: the 106-industry directory, subcategories, administrator-managed industry records, self-service setup and assisted setup.
- Merchant workspace: overview, industry-aware navigation, website builder, products/services, orders/bookings, customers/enquiries, analytics, AI assistant, WhatsApp simulation, billing and settings.
- Industry tools: reusable modules for appointments, menus, property listings, rooms, projects and general business operations, with the selected industry shaping the workspace.
- Storefront preview: live merchant-facing product view with internal test checkout.
- Template library: 2,120 published records (20 directions for each of 106 industries), with server-side search, filters, sorting, pagination, persisted favourites, detailed previews, desktop/tablet/390 × 844 mobile preview and template selection.
- AI layer: record-based business assistant and suggestion-based website editor. Suggestions are previewed and require approval; destructive or broadcast actions require confirmation.
- Platform operations: plan/entitlement editor and super-admin view.
- Integration boundary: payment, delivery, WhatsApp, email, storage and domain cards explicitly separate live-ready architecture from simulated demo actions.

## Persistence and tenancy

The existing `users` table remains the auth anchor. Business-domain tables are defined in Drizzle as tenant-scoped records: businesses, products, services, orders, bookings, customers, enquiries, subscriptions, plans, conversations, onboarding requests and audit logs. Every domain query takes a business id; RBAC is represented by the user role and staff records. Until external credentials and migrations are connected, the UI uses honest `SIMULATED` state and seeded demo records rather than pretending to have live gateway delivery.

Authenticated favourites, industry records, templates, versions, storefront drafts and published snapshots are PostgreSQL-backed. Template selection copies the published version into the merchant's draft as a `templateSnapshot`; public storefronts render that snapshot, so later template edits do not silently change an existing website. Server procedures enforce business access, plan entitlements, industry matching and administrator authorization.

The marketplace uses server-side pagination and SQL filtering/sorting, indexed search fields and JSONB indexes. Preview rendering is isolated from merchant records and uses demo content only. Production integrations still require their own credentials and staging verification.

## Runtime and delivery

- Local development: `pnpm dev` on port 3000.
- Pilot target: one Dockerized modular monolith on a VPS, behind Caddy or Nginx; PostgreSQL and Redis run as separate services in the same Compose deployment initially.
- Cloudflare provides DNS, proxy/CDN, SSL/TLS, baseline edge security and R2 object storage. The current Express runtime is not deployed to Workers.
- Keep staging and production separated. Store secrets in deployment environment configuration, never in Git.
- `/api/health` remains unauthenticated and suitable for deployment checks.
- `public/manus-routes.json` lists user-facing routes.
- Backups must be encrypted, stored off-server in R2 and regularly restored in a test environment.
- The current Manus Preview is a demonstration environment, not the production hosting architecture.

## Design direction

Chosen: **Lagos editorial commerce** — warm paper, ink, bottle green and electric coral with asymmetrical editorial panels. Contemporary West African editorial design meets calm fintech operations: tactile surfaces, strong ink typography, narrow labels and confident color blocking.

### Core principles
1. Let the data breathe: generous negative space around important numbers.
2. Make every state legible: live, simulated, needs attention and confirmed are never just color.
3. Use contrast as hierarchy: ink for decisions, coral for momentum, muted sage for healthy operations.
4. Feel made, not generated: asymmetry, restrained borders and bespoke microcopy over generic gradient sludge.

### Color philosophy
A near-black ink gives merchants confidence and keeps dashboards readable. Limestone backgrounds recall paper invoices and storefront walls. Bottle green signals trustworthy operations; coral is reserved for moments of action and growth. The signature brand color is **Naija Coral `#F05D45`**.

### Layout and interaction
The app uses a left rail plus a wide editorial workbench. KPI cards are offset instead of identical, and the primary panel always has a distinct stage. Mobile collapses the rail into a hamburger/bottom-sheet navigation while preserving a single dominant action. Interactions use 160–220ms fades and small lifts; AI suggestions enter as stacked alternatives, not auto-applied rewrites.

### Typography and voice
Use `Manrope` for interface text and metrics, with `DM Serif Display` for editorial headlines. Uppercase labels use compact tracking; major numbers are tight and prominent. Brand voice: grounded, ambitious and warm — “Know what moved today. Make the next move with confidence.”

### Wordmark and mark
The mark is a compact coral square with a cream “N” cut through it like a folded receipt. The wordmark is a high-contrast serif beside a utilitarian sans label: NaijaShop / COMMERCE OS.
