# Architecture decision 0001: pilot hosting, database and Cloudflare

Status: Accepted for the pilot architecture; implementation and live provisioning are still in progress.
Date: 14 December 2026
Source of truth: `nigeria_ai_business_platform_feasibility_roadmap.pdf` (28 November 2026).

## Decision

Use one containerized modular monolith on a VPS for the initial controlled pilot. Keep Cloudflare in front of the application and use Cloudflare R2 for customer media and off-server backups. Do not split the product into microservices and do not deploy the current Express server directly to Workers.

### Application and runtime

- Preserve the current React + TypeScript + Express + tRPC modular monolith during the first infrastructure migration. The current repository is Vite/Express, not Next.js; a framework rewrite is not a prerequisite for fixing database durability and deployment.
- Package the Node application in Docker.
- Put Caddy or Nginx in front of the app. Do not expose the Node port directly.
- Keep staging and production separate.
- Keep API, scheduled work and worker entry points in the same codebase, with independently runnable processes when needed.

The feasibility report names Next.js + TypeScript as its preferred web framework. The existing repository is Vite + React + Express. We are deliberately avoiding a simultaneous framework rewrite and database migration: preserve the existing working UI and modular monolith first, establish a tested production deployment, then evaluate a Next.js migration as a separately scoped change if it creates measurable value.

## Database

Use PostgreSQL as the canonical transactional database, with Drizzle ORM and checked-in migrations.

Why:
- The product is multi-tenant and transaction-heavy: orders, inventory, payment reconciliation, subscriptions, bookings and staff permissions need relational integrity and transactions.
- PostgreSQL is the explicit database recommendation in the feasibility report.
- It avoids tying the core business data to a proprietary platform runtime.
- Start with PostgreSQL on the pilot VPS to control fixed cost; move it to a separate managed database or host only when measured CPU, memory, I/O, recovery or availability requirements justify it.

MySQL was present in the Manus-exported starter. Its presence was inherited from that runtime, not selected by the feasibility study. Do not treat the current MySQL adapter as the final architecture. Do not remove or overwrite any existing database until its data has been inventoried and a tested export/import and rollback plan exists.

## Background jobs

Use Redis + BullMQ only for workloads that genuinely need asynchronous execution and retries: email, webhook processing, AI tasks, image processing, imports and scheduled reports. Keep request/response business transactions in PostgreSQL. Start with one Redis service on the same pilot VPS; monitor queue depth and memory. Do not add Kafka or microservices.

## Cloudflare responsibilities

Cloudflare complements the VPS; it does not replace the transactional database or the Node application in this pilot:

- DNS: authoritative DNS for the platform domain and merchant custom domains where configured.
- Proxy/CDN: proxy public web traffic to the VPS origin; configure SSL/TLS in Full (strict) mode once the origin certificate is valid.
- Security: baseline DDoS/WAF protections, rate limits for sensitive endpoints, and Turnstile for exposed high-risk forms where appropriate.
- R2: product images, storefront media, exports and encrypted off-site database backups. Keep an application storage abstraction; never store customer uploads on the VPS filesystem as the durable copy.
- Custom domains: prove hostname routing, TLS and tenant resolution before selling the feature broadly.

The business plan's initial Cloudflare role is DNS, proxy, SSL and R2. Cloudflare Workers are not required to run this Express application and would require an additional runtime/compatibility migration. Do not add Workers, D1, KV, Durable Objects or Cloudflare Queues without a concrete requirement and a cost/consistency comparison.

## Pilot sizing and cost discipline

Follow the feasibility report's staged procurement:
- First test a single 2 vCPU / 4 GB VPS for staging and load tests.
- For a controlled pilot, 4 vCPU / 8 GB is the safer single-host target if the same host runs app, PostgreSQL, Redis and workers.
- The report's 28 November 2026 indicative local VPS references were Nefoxion Growth at ₦21,400/month and Pro at ₦39,800/month, with a ₦3,000/day backup add-on; verify actual current checkout prices, VAT, SLA, region, support and restore capability before purchase.
- Do not buy multiple servers, paid WhatsApp capacity or large AI commitments before pilot demand is validated.
- Encrypt database backups, store them off-server in R2, retain multiple restore points and rehearse restore. VPS snapshots alone are not a backup strategy.

These are planning references, not live quotes or a claim that any server has been purchased.

## Payments, AI and messaging cost boundaries

- Paystack first; Flutterwave can follow after the first payment path is reliable.
- Merchants connect their own approved gateway accounts and receive sales proceeds directly. Platform subscription billing is separate.
- AI uses tenant-scoped retrieval from current database records; no per-merchant fine-tuning for routine catalogue changes.
- WhatsApp uses the official WhatsApp Business Cloud API only. It is metered with caps, alerts and top-ups/pass-through; no unlimited usage and no unofficial WhatsApp Web automation.
- External services remain explicitly simulated until real credentials, webhook verification and reconciliation tests are in place.

## Required migration gates

1. Inventory current database tables, migrations, connection provider and any non-demo data.
2. Convert Drizzle schema and all queries to PostgreSQL without changing business behavior.
3. Generate and review PostgreSQL migrations; test from an empty database in CI.
4. Export and import any real existing data; compare row counts and critical relationships.
5. Run tenant-isolation, order/inventory transaction, payment idempotency and booking conflict tests.
6. Deploy staging with Docker Compose and reverse proxy; verify health, logs, restart behavior and rollback.
7. Configure Cloudflare DNS/proxy/R2 using account credentials supplied through secure secrets, never committed to Git.
8. Test encrypted off-server backup and restore before production cutover.

No production database cutover is permitted until the migration and restore gates pass.
