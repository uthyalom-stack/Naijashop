# NaijaShop — Nigeria-first business operating system

NaijaShop is a multi-industry business platform for Nigerian merchants and service businesses. It combines professional storefronts, industry-aware operations, bookings and orders, customer management, an AI assistant, WhatsApp handover, billing, and platform administration in one responsive product.

## Current Preview

The managed Preview is available at [naijashop-hbbcqaqh.manus.space](https://naijashop-hbbcqaqh.manus.space).

The current demo includes 34 named industries plus an extensible **Other business** option and 350 generated template records: 10 style directions for each industry entry. The template library supports search, filters, favourites, previews, desktop/mobile modes, live demos, selection and customization flows.

## Demo access

- Merchant workspace: `owner@solemate.demo` / `demo123`
- Super-admin workspace: `admin@naijashop.demo` / `demo123`
- Storefront: `/store/solemate`
- Template library: `/templates`
- Onboarding: `/onboarding`

## Local development

Requirements: Node.js, pnpm, and access to the project’s configured database/services when exercising production-backed integrations.

```bash
pnpm install
pnpm dev
```

The development server uses port 3000 by default and honours `PORT`. Useful commands:

```bash
pnpm check       # TypeScript validation
pnpm test        # Vitest application and catalog tests
pnpm build       # Vite client and Express production bundle
pnpm start       # Serve the production bundle
pnpm db:migrate  # Apply checked-in database migrations
pnpm db:push     # Generate and apply schema changes when configured
```

## Architecture

The project is a TypeScript modular monolith. The client uses React 19, Vite, Tailwind CSS, Wouter, Lucide React and chart surfaces. The server uses Express with tRPC and Drizzle ORM. The pilot database target is PostgreSQL; the Manus-exported MySQL adapter is being retired. Cloudflare R2 is the media-storage target. `client/public` contains Vite-served public assets. `client/public/manus-routes.json` is the user-facing route manifest, and `/api/health` is the deployment health endpoint.

The current Preview keeps the walkthrough immediately usable with seeded records and localStorage persistence for demo orders, preferences and selections. The intended pilot deployment is Docker Compose on one VPS, with PostgreSQL and Caddy, fronted by Cloudflare DNS/proxy/SSL and using R2 for media and off-server backups. See [`ops/DEPLOYMENT.md`](ops/DEPLOYMENT.md) and `docs/architecture/0001-pilot-hosting-database-cloudflare.md`. The current Manus OAuth dependency still needs replacement before independent production deployment.

## Industry operations

The workspace activates reusable modules for appointments, food menus, property listings, hotel rooms, projects and general business operations. Product businesses use product, inventory and order concepts; food, beauty, real-estate, hospitality and professional-service businesses receive more relevant navigation and workflows instead of being forced into one ecommerce-only dashboard.

## Integrations and demo boundaries

Payment, delivery, WhatsApp Business Cloud API, email, storage and custom-domain integrations are represented with explicit simulated states until credentials and provider configuration are supplied. Demo checkout is an internal test flow and is not real payment collection. The intended production seams include Paystack, Flutterwave, official WhatsApp Cloud API, delivery providers such as Shipbubble, transactional email, Cloudflare R2 and DNS/CDN infrastructure.

## Repository hygiene

Do not commit `.env` files, API keys, passwords, private certificates or generated credentials. Use environment variables and local secret management. The repository’s tracked source is the complete NaijaShop project, including frontend, backend, assets, documentation, configuration and tests.

## Project documents

- [`requirements.md`](requirements.md) — product requirements, acceptance bar and honest limitations.
- [`architecture.md`](architecture.md) — design system, modular architecture, tenancy and production mapping.

## License and ownership

This repository is owned and maintained by `uthyalom-stack`. Add a project-specific license before distributing the code publicly.


## AI assistant and customer communications

The merchant AI assistant uses the configured OpenAI-compatible provider (AI_API_BASE_URL, AI_API_KEY, AI_MODEL). Business conversations and message history are stored per business and per signed-in user. AI token usage is recorded against each business's rolling 30-day plan allowance.

Customer email sending uses Resend. Configure RESEND_API_KEY and RESEND_FROM_EMAIL with a verified sender domain.

WhatsApp uses Meta's official WhatsApp Business Cloud API. Configure a Meta app webhook at /api/webhooks/whatsapp and set WHATSAPP_APP_SECRET. Merchants connect their own WhatsApp Business phone number ID, WABA ID, permanent access token and webhook verify token in the merchant workspace. Tokens are encrypted using PAYMENT_ENCRYPTION_KEY. The merchant's plan must include WhatsApp. Meta webhook subscriptions should include messages; inbound messages and delivery/read statuses are stored in the tenant-scoped customer message log.

No provider credentials are committed to this repository. Provider delivery requires valid credentials, verified sender details and Meta business approval.
