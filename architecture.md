# NaijaShop architecture

## Product shape
NaijaShop is a Nigeria-first, multi-industry business operating system. The first release is a modular monolith: a React + TypeScript client served by the Express runtime, with tRPC procedures and Drizzle-backed MySQL persistence where available. Demo-mode records are designed to work immediately in Preview, while localStorage provides a resilient client-side fallback for the walkthrough.

## Core modules

- Public marketing site: home, pricing, templates, how it works, support and assisted onboarding CTA.
- Searchable onboarding: 34 named industries plus an extensible Other business option, subcategories, self-service setup and assisted setup.
- Merchant workspace: overview, industry-aware navigation, website builder, products/services, orders/bookings, customers/enquiries, analytics, AI assistant, WhatsApp simulation, billing and settings.
- Industry tools: reusable modules for appointments, menus, property listings, rooms, projects and general business operations, with the selected industry shaping the workspace.
- Storefront preview: live merchant-facing product view with internal test checkout.
- Template library: 350 generated records (10 style directions for each of 34 named industries plus Other business), searchable and filterable with favourites, descriptions, live-demo preview, desktop/mobile preview and select/customize actions.
- AI layer: record-based business assistant and suggestion-based website editor. Suggestions are previewed and require approval; destructive or broadcast actions require confirmation.
- Platform operations: plan/entitlement editor and super-admin view.
- Integration boundary: payment, delivery, WhatsApp, email, storage and domain cards explicitly separate live-ready architecture from simulated demo actions.

## Persistence and tenancy

The existing `users` table remains the auth anchor. Business-domain tables are added in Drizzle as tenant-scoped records: businesses, products, services, orders, bookings, customers, enquiries, subscriptions, plans, conversations, onboarding requests and audit logs. Every domain query takes a business id; RBAC is represented by the user role and staff records. Until external credentials and migrations are connected, the UI uses honest `SIMULATED` state and seeded demo records rather than pretending to have live gateway delivery.

The current Preview walkthrough persists demo orders, selections, favourites and business preferences in localStorage so the experience remains usable without credentials. Production mapping is documented as a follow-up seam: database migrations, tenant isolation, validation, audit logs, background jobs, webhook verification, rate limiting and secure authentication remain required before production launch.

## Runtime and delivery

- Managed Webdev project with Server, Database and Redis enabled.
- `pnpm dev` through the managed runtime on port 3000.
- `public/manus-routes.json` lists user-facing routes.
- `/api/health` remains unauthenticated and suitable for deployment checks.
- Explicit route-manifest handling prevents SPA fallback from corrupting JSON responses.
- The release is a functional product walkthrough; production credentials, OAuth edge cases, webhook signatures and worker hardening are documented follow-up seams rather than hidden behind fake success states.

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
