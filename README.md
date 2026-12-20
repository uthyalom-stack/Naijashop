# NaijaShop — Nigeria-first business operating system

NaijaShop is a multi-industry SaaS for Nigerian merchants and service businesses. It brings storefronts, industry-aware operations, orders and bookings, customer management, payments, delivery, AI assistance, customer communications and platform administration into one responsive workspace.

## Repository status

The GitHub repository is the source of truth for the application. The older Manus preview is a design/prototype reference only; its demo credentials, localStorage state and integration labels must not be treated as production application behavior.

The template marketplace is database-backed. Its verified seed covers 106 business industries with 20 industry-specific template records each (2,120 published records total). Each record carries its own industry assignment, subcategories, supported pages, modules, features, access tier, sample content, preview configuration and recoverable versions. The 20 design recipes vary navigation, hero, content, story, typography, surface and motion; `shared/templateDesign.ts` resolves the recipe against the industry group so the same template key renders an industry-appropriate structure. These are configurable industry-specific storefront templates, not 2,120 separately hand-coded renderer implementations. PostgreSQL `industryDirectory` and `siteTemplates` are the source of truth; `server/templateSeeds.ts` assigns the recipe to each preset.

## Core experiences

- Public marketing site, onboarding and industry-aware template discovery.
- Responsive merchant workspace with business switching, guided setup and module-based navigation.
- Business registration, email verification, password recovery, verified email changes and optional authenticator MFA.
- Team roles, invitations, seat limits and per-module read/edit permissions.
- Tenant-scoped products, categories, inventory, orders, customers and industry operations.
- Storefront builder, saved drafts, publishing and public storefront pages.
- Merchant-owned Paystack configuration and verified payment webhooks.
- Delivery workflows with Shipbubble integration seams.
- Persistent AI conversations and customer communications, including Meta WhatsApp Business Cloud API integration.
- Super-admin business, subscription, usage, support and audit operations.

A feature is only live when its required provider credentials and account configuration are supplied. Do not interpret a UI control or integration adapter as proof that a merchant account has been connected.

## Local development

Requirements: Node.js 24, pnpm 10.18 and PostgreSQL 16 for the full database-backed application.

```bash
pnpm install
pnpm dev
```

The development server uses port 3000 by default and honours `PORT`. Useful commands:

```bash
pnpm check       # TypeScript validation
pnpm test        # Vitest suite
pnpm build       # Vite client and Express production bundle
pnpm start       # Serve the production bundle
pnpm db:migrate  # Apply checked-in database migrations
```

## Architecture

The application is a TypeScript modular monolith. The client uses React, Vite, Tailwind CSS and Wouter. The server uses Express, tRPC and Drizzle ORM. PostgreSQL is the application database. Media storage uses an S3-compatible adapter, configured for Cloudflare R2 when credentials are available.

Database changes are tracked in `drizzle/` and applied in migration order. Tenant-owned records must be accessed through business-scoped authorization checks. Server procedures enforce permissions; hiding a dashboard control is not an authorization boundary.

## Phase 1 foundation

The Phase 1 platform foundation includes:

- Server-backed onboarding drafts, optional-step skipping and persisted workspace completion.
- Business profiles with descriptions, operating information, primary addresses and multiple service locations.
- Workspace switching, breadcrumb/page titles and explicit loading, empty, success and error feedback across merchant and admin views.
- Verified account recovery, password reset, optional TOTP MFA, platform suspension/reinstatement and session revocation.
- Owner, manager, staff and viewer access with module-level permissions.
- Single-use, expiring team invitations, staff deactivation/reactivation and staff-seat enforcement.
- Tenant-scoped global search, persistent notifications, validated public image uploads and private PDF storage with authorized expiring download links.
- Environment-specific development/test/production configuration and PostgreSQL migration tests for clean installs, repeat runs and upgrades from the previous release.
- TypeScript checks, Vitest tests, production build and Playwright browser verification.

Phase 1 is not considered complete until the pull request's required checks pass and the changes are merged into `main`.

## Phase 2 marketplace and preview system

Phase 2 adds the complete merchant template journey:

- A 106-industry directory with administrator-managed descriptions, groups, subcategories, modules, ordering, featured status and activation.
- Data-driven featured, popular, recently added and related industry discovery.
- A 2,120-template catalogue with server-side search, filters, sorting and pagination, plus account-backed favourites.
- Interactive desktop, tablet and exact 390 × 844 mobile previews with working navigation, demo cart, enquiry and booking interactions.
- Backend subscription gating for premium templates, with required-plan explanations in the interface.
- Template administration for publishing, archiving, restoring, duplicating, version history and sample/preview configuration.
- A structured builder handoff that transfers the selected published template version, pages, sections, styling, modules, features and sample content. Existing merchant websites keep their published snapshot until the merchant publishes again.
- A personal design direction in the storefront builder: merchants can edit hero copy, choose a font family, hero layout and announcement bar, and hide or reorder sections before publishing.

## Environment and integrations

Use `.env.development.example`, `.env.test.example` or `.env.example` as the starting point for the matching environment. See [ops/ENVIRONMENTS.md](ops/ENVIRONMENTS.md). Never commit credentials, API keys, database passwords or private certificates.

- Resend requires a verified sender and valid API key for real email delivery.
- Paystack requires a merchant secret key and a correctly configured webhook.
- WhatsApp requires Meta Business Cloud API credentials, webhook configuration and an eligible merchant plan.
- Shipbubble requires provider credentials and valid pickup/delivery configuration.
- S3-compatible media storage requires bucket credentials and a public asset URL configuration.
- AI responses require the configured AI provider credentials and model.

Automated tests use isolated test or mock services where appropriate. Those tests verify application behavior; they do not replace live provider smoke tests before production rollout.

## Project documents

- [`requirements.md`](requirements.md) — product requirements and acceptance criteria.
- [`architecture.md`](architecture.md) — architecture, design system and tenancy model.

## Security and repository hygiene

Do not commit `.env` files, API keys, passwords, private certificates or generated credentials. Validate all external input, verify provider webhooks, enforce tenant access on the server, and retain audit history for sensitive business and platform actions.

This repository is maintained by `uthyalom-stack`.
