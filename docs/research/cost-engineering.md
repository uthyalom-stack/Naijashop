# NaijaShop Cost Engineering & Technology Economics

**Initial research date:** 17 December 2026  
**Purpose:** Minimize total cost of ownership while maintaining reliability, security, product quality and a credible path to scale.

## Non-negotiable cost principles

1. Evaluate total cost of ownership (TCO), not just subscription price: compute, storage, bandwidth, backups, observability, support, engineering time, incidents, migration and payment/provider fees.
2. Every recurring cost must have an owner, purpose, pricing unit, expected monthly usage, free allowance, overage rate, budget alert and fallback.
3. No paid service is adopted without comparing at least one credible open-source/self-hosted option and one managed option, where applicable.
4. Do not self-host stateful infrastructure until we can operate backups, restore tests, upgrades, security patches, monitoring and incident response.
5. Use usage caps, quotas, spending alerts and per-tenant metering for variable-cost features (AI, WhatsApp, email, storage, image transforms, shipping labels).
6. Keep provider adapters and portable data formats to avoid lock-in.
7. Recheck vendor pricing and terms before launch and at least quarterly; this document is a dated snapshot, not a permanent price guarantee.
8. Never expose provider secrets to browser code or commit secrets to Git.

## Initial recommended baseline

### Application runtime and edge

**Candidate:** Cloudflare Workers for edge functions/static delivery where the application runtime is compatible; otherwise retain a simple containerized Node.js service on one VPS and use Cloudflare for DNS/CDN/proxy.

**Evidence**
- Workers Free currently lists 100,000 requests/day and a 10ms CPU limit on the public plan page.
- Workers Paid starts at $5/month and includes higher allowances; usage beyond the included limits is metered. Cloudflare says there are no additional data-transfer/throughput charges for Workers.
- Cloudflare spending limits are available for Workers Paid.

**Decision:** Do not migrate the current Express/tRPC runtime to Workers solely to chase a free tier. First verify compatibility of the actual runtime, libraries, database driver, background work and request duration. A single VPS can be simpler and cheaper for a conventional Node process until operational needs justify splitting services.

**Sources**
- https://developers.cloudflare.com/workers/platform/pricing/
- https://www.cloudflare.com/plans/developer-platform-pricing/

### Database

**Candidate:** PostgreSQL as the canonical relational database, using the existing Drizzle schema and migrations, on a managed service or on the same VPS initially with a separate persistent volume and offsite backups.

**Evidence**
- PostgreSQL is open source under a permissive PostgreSQL License, with no software licence fee.
- Supabase currently lists a $25/month Pro plan, with 8 GB database disk, 100 GB storage and 250 GB egress included; its free tier may pause projects after inactivity and is limited to 500 MB database storage.
- Turso pricing page currently says Turso is now part of Supabase; its current free/developer/scaler tiers and product ownership should be reassessed before selecting it as a long-term core dependency.

**Decision:** Keep PostgreSQL as the project target because the current repository documentation and authenticated multi-tenant requirements already point there. Compare managed PostgreSQL against VPS-hosted PostgreSQL using actual backup, restore, availability and engineering costs. Do not move to SQLite/Turso or D1 without a migration and workload justification.

**Sources**
- https://www.postgresql.org/about/licence/
- https://www.postgresql.org/docs/current/intro-whatis.html
- https://supabase.com/pricing
- https://turso.tech/pricing

### Object storage and media

**Candidate:** Cloudflare R2 for merchant uploads, product images, generated assets and backup copies, with image optimization/CDN in front.

**Evidence**
- R2 currently includes 10 GB-month storage, 1 million Class A operations and 10 million Class B operations per month on the free allocation.
- Standard storage is currently listed at $0.015/GB-month, Class A $4.50/million and Class B $0.36/million; internet egress is free.
- Cloudflare has announced a Standard storage price change to $0.0185/GB-month for new pay-as-you-go subscriptions from 1 January 2027; existing accounts have a transition date. Recheck the actual billing account and effective date.
- Cloudflare Images offers up to 5,000 unique transformations/month on its free transformation tier for images stored elsewhere; paid image storage/delivery is separately priced.

**Decision:** Prefer R2 over egress-priced object storage for public storefront media, subject to testing image delivery and cache behaviour. Store originals, generate a small set of deterministic variants and avoid repeated unique transformations. Keep database backups encrypted and verify restore procedures.

**Sources**
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/images/pricing/

### Cache and background jobs

**Candidate:** Start with PostgreSQL-backed job/outbox tables and a lightweight worker process; consider Cloudflare Queues or Valkey only when deployment architecture and throughput justify them.

**Evidence**
- Cloudflare Queues includes 10,000 operations/day on Workers Free; Workers Paid includes 1 million operations/month then $0.40/million. Operations are counted per message read/write/delete in 64 KB units.
- Valkey is an open-source BSD-licensed in-memory datastore backed by the Linux Foundation; it can support cache, queues and other key-value workloads.

**Decision:** Do not add Redis/Valkey and a managed queue service by default. Use durable DB outbox + retry worker initially. Add Valkey for measured cache/session/queue needs, or managed Queues when operational simplicity outweighs per-message cost. Never use cache as the sole source of truth for orders, payments or inventory.

**Sources**
- https://developers.cloudflare.com/queues/platform/pricing/
- https://valkey.io/
- https://www.linuxfoundation.org/press/linux-foundation-launches-open-source-valkey-community

### Email

**Candidate:** Compare Amazon SES, Brevo and Resend on actual transactional and marketing requirements, domain reputation, suppression handling, inbound support, logs and regional deliverability.

**Evidence**
- Amazon SES Essentials currently lists $0.16 per 1,000 emails for the first 10 million monthly emails, with tiered rates at higher volume. Other services and features may add charges.
- Transactional email requires SPF, DKIM, DMARC, bounce/complaint handling and suppression lists regardless of provider.

**Decision:** Use a transactional provider with a low per-message cost and reliable webhook events. Keep marketing email separate from critical account/order notifications so campaigns cannot damage transactional deliverability. Re-evaluate after measuring volume.

**Source**
- https://aws.amazon.com/ses/pricing/

### Payments (Nigeria)

**Evidence from current published pricing**
- Paystack lists local Nigerian transactions at 1.5% + ₦100, with the ₦100 waived below ₦2,500 and a ₦2,000 local fee cap. International pricing is listed separately.
- Flutterwave lists 2% for local Nigerian collections and 4.8% for international collections on its Nigeria pricing page; transfer fees and VAT are additional.
- Payment fees are transaction costs, not infrastructure costs. A platform must decide whether merchants connect their own gateway accounts or whether a platform-level collection/settlement model is legally and commercially supported.

**Decision**
- Build gateway adapters and support merchant-owned gateway credentials first unless a platform settlement model has been reviewed and approved.
- Do not absorb gateway charges silently. Show merchant fee responsibility and any platform fee transparently.
- Verify current commercial terms, settlement timing, chargebacks, refunds, transfer fees, VAT and marketplace/subaccount requirements directly with each provider.

**Sources**
- https://paystack.com/pricing
- https://support.paystack.com/en/articles/2130306
- https://www.flutterwave.com/ng/pricing

### WhatsApp

**Evidence**
- WhatsApp Business Platform pricing is based on message category and recipient market; provider/platform fees may be additional.
- Public third-party reproductions of the Nigeria rate card effective 1 October 2026 list marketing messages at $0.0516 and utility/authentication/service at $0.0067 per delivered message, with service-window rules and eligibility/volume nuances. These values must be verified against Meta's live official rate card before any customer price is published.
- Unofficial WhatsApp Web automation is not an acceptable production substitute because it creates policy, reliability and account-ban risks.

**Decision**
- Keep WhatsApp automation as a paid add-on or plan with explicit usage allowances and overage controls.
- Meter by tenant, category and delivered message; provide a cost estimator and hard monthly caps.
- Prefer official Cloud API or a verified BSP; separate Meta charges from BSP and AI inference costs.
- Do not bundle unlimited AI/WhatsApp into low-price plans.

**Source**
- https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/

### Monitoring and error tracking

**Candidate:** OpenTelemetry instrumentation plus self-hosted or low-cost compatible monitoring; compare GlitchTip, SigNoz, Grafana stack and hosted Sentry.

**Decision:** Instrument traces, metrics and structured logs with vendor-neutral OpenTelemetry APIs where practical. Avoid retaining sensitive customer payloads. Begin with the minimum viable monitoring needed for uptime, errors, queue health, payment/webhook failures and database saturation. Select a hosted service if self-hosting its storage and upgrades would cost more engineering time than the subscription.

**Sources to validate in dedicated research round**
- https://opentelemetry.io/
- https://signoz.io/
- https://glitchtip.com/
- https://grafana.com/oss/

## Costs that must be measured per merchant

- Storage GB and image transformation count.
- Monthly storefront requests and bandwidth/cache hit ratio.
- Database reads/writes, storage, backup retention and restore time.
- Email messages by transactional/marketing category.
- WhatsApp messages by category and country.
- AI input/output tokens, model, retries and tool calls.
- Shipping quote requests, successful bookings, labels and provider charges.
- Payment transaction fees, refunds, disputes and transfer charges.
- Custom domains, DNS and certificate management.
- Support and assisted onboarding labour.
- Monitoring ingestion and retention.

## Cost model template

For each provider/service, maintain:
- Provider and product
- Feature served
- Free allowance and expiry/conditions
- Unit price and currency
- Expected monthly quantity at 10 / 100 / 1,000 / 10,000 merchants
- Fixed and variable monthly cost
- One-time setup and migration cost
- Engineering/operations hours
- Vendor lock-in and data export route
- SLA, support and failure impact
- Cost owner and alert threshold
- Cheaper alternative and migration trigger
- Date last verified

## Provisional scale policy

- **Prototype:** use free tiers and seeded/simulated integrations; no production promises.
- **First paying merchants:** one simple production deployment, PostgreSQL, encrypted offsite backups, R2 media, provider adapters, basic monitoring and explicit budgets.
- **Growing usage:** separate worker processes, managed database if operational burden warrants it, queues/cache based on metrics, per-tenant cost and usage reporting.
- **Large scale:** optimize hot paths, isolate noisy tenants, introduce read replicas/partitioning only when measured, negotiate volume pricing and use multi-region architecture only when required.

## Outstanding validation before final architecture/cost decision

1. Inspect the actual current GitHub source, lockfile, deployment files and migrations; reconcile README/architecture/requirements documentation.
2. Confirm VPS provider pricing, region latency to Nigeria, IPv4, backup, snapshot, bandwidth, VAT and payment method availability.
3. Obtain official Meta WhatsApp rate card and confirm BSP markups.
4. Confirm Shipbubble multi-tenant/platform account and billing model in writing.
5. Compare transactional email provider quotes using projected volume.
6. Run realistic database/storage/CPU benchmarks against the current application.
7. Build a monthly unit-economics model using current plan prices and expected merchant usage.

## Change log

- 2026-12-17: Initial cost-engineering policy and first-pass provider comparison recorded. Prices are dated snapshots and must be rechecked before purchase or launch.
