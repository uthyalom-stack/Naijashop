# NaijaShop — Nigeria-first business operating system

NaijaShop is a multi-industry business platform for Nigerian merchants and service businesses. It is being built as a responsive, tenant-aware operating system for storefronts, commerce, bookings, customer management, AI assistance and platform administration.

## Preview

The managed design preview is available at [naijashop-hbbcqaqh.manus.space](https://naijashop-hbbcqaqh.manus.space).

The preview currently presents 34 named industries plus an extensible Other business option and 350 generated template/style-direction records. Those records are not yet 350 independently implemented, production-ready website themes; the template library and industry-specific experiences remain under active development.

## Local development

Requirements: Node.js, pnpm and a PostgreSQL database.

```bash
pnpm install
pnpm dev
```

The development server uses port 3000 by default and honours `PORT`.

```bash
pnpm check       # TypeScript validation
pnpm test        # Vitest tests
pnpm build       # Vite client and Express production bundle
pnpm start       # Serve the production bundle
pnpm db:migrate  # Apply checked-in PostgreSQL migrations
```

## Architecture

The repository is a TypeScript modular monolith:
- Client: React 19, Vite, Tailwind CSS, Wouter and Lucide.
- Server: Express, tRPC and Drizzle ORM.
- Database: PostgreSQL as the canonical transactional store.
- Auth: self-hosted email/password flow with secure session cookies.
- Payments: merchant-owned Paystack credentials and webhook verification.
- Media: storage abstraction prepared for Cloudflare R2.

The accepted pilot deployment design is Docker Compose on a single VPS with PostgreSQL and a reverse proxy, fronted by Cloudflare DNS/proxy/SSL. R2 is the target for customer media and off-server backups. This is an architecture decision, not a claim that hosting or Cloudflare resources have been provisioned. See [the hosting decision](docs/architecture/0001-pilot-hosting-database-cloudflare.md).

## Current database-backed capabilities

The repository includes tenant-scoped business onboarding and profile settings, catalogue/customer/service records, orders and order-line snapshots, inventory movements, appointment bookings, merchant-owned Paystack payment flows, editable/published storefront settings with revisions, central subscription plans and entitlements, and a record-grounded AI assistant with usage metering.

The storefront can record guest order requests and delivery/pickup details. Product option selections and packaged weights are captured on order lines. These are foundations for courier fulfilment, not a claim that Shipbubble is already connected.

## External integration status

- Paystack: implemented in the server; merchant API credentials are still required to collect real payments.
- Shipbubble: delivery address and weight capture are implemented; live validation, rates, shipment labels and tracking remain outstanding.
- WhatsApp: the current interface is not a live WhatsApp connection. Production messaging must use the official WhatsApp Business Cloud API.
- Flutterwave, R2 uploads, transactional email, custom domains and durable background jobs remain outstanding or require provider credentials.
- No Cloudflare deployment or production cutover is claimed.

## Security and repository hygiene

Never commit `.env` files, API keys, passwords, private certificates or generated credentials. Keep secrets in deployment environment variables or a secret manager. Tenant ownership must be checked server-side for every business record read or write. All schema changes require reviewed, numbered PostgreSQL migrations.
