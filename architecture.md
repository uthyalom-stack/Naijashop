# NaijaShop architecture

## Product shape
NaijaShop is a Nigeria-first commerce operating system for small businesses. The first release is a modular monolith: a React + TypeScript client served by the Express runtime, with tRPC procedures and Drizzle-backed MySQL persistence where available. Demo-mode records are designed to work immediately in Preview and local storage provides a resilient client-side fallback for the walkthrough.

## Core modules

- Public marketing site: home, pricing, templates, how it works, support and assisted onboarding CTA.
- Merchant workspace: overview, storefront builder, products, orders, customers, WhatsApp simulation, analytics and settings.
- Storefront preview: a live merchant-facing product view with internal test checkout.
- AI layer: suggestion-based website editor and a business assistant that returns answers from the demo business record set; destructive or broadcast actions require confirmation.
- Platform operations: plan/entitlement editor and a compact super-admin view.
- Integration boundary: payment/delivery/WhatsApp cards explicitly separate live-ready architecture from simulated demo actions.

## Persistence and tenancy

The existing `users` table remains the auth anchor. Business-domain tables are added in Drizzle as tenant-scoped records: businesses, products, orders, customers, subscriptions, plans, conversations, onboarding requests and audit logs. Every domain query takes a business id; RBAC is represented by the user role and staff records. Until external credentials exist, the UI uses honest `SIMULATED` state and seeded demo records rather than pretending to have live gateway delivery.

## Runtime and delivery

- Managed Webdev project with Server, Database and Redis enabled.
- `pnpm dev` through the managed runtime on port 3000.
- `public/manus-routes.json` lists user-facing routes.
- `api/health` remains unauthenticated and suitable for deployment checks.
- The first milestone is a functional product walkthrough; production credentials, OAuth edge cases, webhook signatures and background-worker hardening are documented as follow-up seams rather than hidden behind fake success states.

## Design direction

Three possible directions were considered:

1. **Lagos editorial commerce** (0.04): warm paper, ink, bottle green and electric coral with asymmetrical editorial panels.
2. **Midnight operator** (0.07): dark graphite, sharp lime accents and dense data surfaces built like a trading terminal.
3. **Soft utility** (0.06): pale blue-gray, indigo and rounded cards with a conventional SaaS dashboard tone.

Chosen: **Lagos editorial commerce**.

### Design movement
Contemporary West African editorial design meets calm fintech operations: tactile paper-like surfaces, strong ink typography, narrow labels and confident color blocking.

### Core principles
1. Let the data breathe: generous negative space around important numbers.
2. Make every state legible: live, simulated, needs attention and confirmed are never just color.
3. Use contrast as hierarchy: ink for decisions, coral for momentum, muted sage for healthy operations.
4. Feel made, not generated: asymmetry, restrained borders and bespoke microcopy over generic gradient sludge.

### Color philosophy
A near-black ink gives merchants confidence and keeps dashboards readable. Limestone backgrounds recall paper invoices and storefront walls. Bottle green signals trustworthy operations; coral is reserved for moments of action and growth. The signature brand color is **Naija Coral `#F05D45`**, warm, energetic and unmistakably ownable.

### Layout paradigm
The app uses a left rail plus a wide editorial workbench. KPI cards are offset instead of identical, and the primary panel always has a distinct stage (overview, builder, or storefront). Mobile collapses the rail into a bottom sheet and preserves a single dominant action.

### Signature elements
- A coral "pulse" marker that appears beside live operational states.
- Thin uppercase eyebrow labels and compact number formatting like a merchant's daily notebook.
- Split-screen previews where storefront surfaces sit against the limestone canvas.

### Interaction and animation
Interactions should feel immediate and tactile: 160–220ms fades and small 4px lifts on cards; no looping spectacle. When an order is created, the timeline advances and the KPI pulse briefly brightens. AI suggestions enter as stacked alternatives, not as an auto-applied rewrite. Theme switching preserves contrast and does not invert coral into neon.

### Typography system
Use `Manrope` for interface text and metrics, with `DM Serif Display` for the occasional editorial headline. Uppercase labels use 11px with 0.14em tracking. Major numbers are 30–44px with tight leading. Body text stays 14–16px with comfortable line height.

### Brand essence and voice
**The commerce OS that understands how Nigerian businesses actually sell.** Personality: grounded, ambitious, warm.

Voice examples:
- “Know what moved today. Make the next move with confidence.”
- “Your store is live. Your next order is closer than you think.”

### Wordmark and mark
The mark is a compact coral square with a cream “N” cut through it like a folded receipt. The wordmark is set in a high-contrast serif beside a utilitarian sans label: NaijaShop / COMMERCE OS.

### Signature brand color
Naija Coral `#F05D45`.
