# Scale, traffic resilience, and domain commerce research

**Research date:** 2026-12-17  
**Status:** research findings and proposed direction; not yet an implementation decision or production capacity guarantee.

This document is part of the ongoing NaijaShop research programme. Prices and provider terms change; verify them in the provider dashboard and contract before purchase. All capacity numbers must be established by load tests against our own application rather than copied from vendor marketing.

## 1. The actual scaling problem

NaijaShop has two distinct workloads:

1. **Platform workload:** merchant dashboard, authentication, catalogue editing, orders, billing, AI, integrations, admin and background jobs.
2. **Storefront workload:** public customer visits to each merchant's website, product/category pages, images, search and checkout.

Do not make every storefront request depend on the same expensive dynamic application/database path. Public storefront pages should be cacheable and preferably pre-rendered or statically generated. Checkout, account, cart mutations, inventory-sensitive actions and personalized responses must remain dynamic and correctly isolated.

A single merchant's campaign must not exhaust the shared database connection pool, worker concurrency, queue capacity or origin CPU for every other merchant.

## 2. Recommended target architecture (provider-neutral)

### Request path

- DNS and edge proxy/CDN in front of every public storefront.
- Resolve the hostname to a tenant using a normalized, verified hostname mapping; never trust a tenant ID supplied by the browser.
- Serve immutable assets and public product/media assets from object storage/CDN.
- Serve public storefront HTML through edge cache or a pre-rendered page cache with explicit cache keys and tenant/host context.
- Route uncached storefront reads to a horizontally scalable application/API tier.
- Route cart, checkout, payment callbacks, customer account and admin paths through dynamic authenticated services; never cache private or payment-sensitive responses.
- Keep database access behind a small number of pooled service connections. Do not open one database connection per visitor.
- Send email, image processing, webhooks, shipping quotes, AI work and analytics aggregation to background queues with retries and dead-letter handling.

### Isolation and fairness

- Tenant-aware request limits, queue limits and workload metrics.
- Per-tenant concurrency and rate limits for expensive endpoints, with separate higher limits for legitimate paid plans.
- Per-tenant quotas for image storage, AI usage, webhook delivery and background jobs.
- A noisy-neighbour policy: throttle abusive or runaway tenant workloads without taking down all tenants.
- Separate public storefront read traffic from merchant dashboard/admin and checkout traffic at routing and capacity-planning levels.
- Use idempotency keys for checkout/order creation and payment/webhook processing.
- Use an outbox pattern for reliable event publication; retry transient failures with backoff and dead-letter persistent failures.

## 3. Traffic-spike protection

### Cache first, scale second

The cheapest request is the one that never reaches the origin. Cache public pages and assets aggressively, with short or event-driven invalidation for catalogue changes. Use immutable, versioned URLs for uploaded assets.

Suggested cache policy:
- Hashed JS/CSS/fonts: long-lived immutable cache.
- Product images: long-lived immutable cache; replace by changing asset URL.
- Public category/product/storefront pages: cache only when response is genuinely public and cache key includes hostname/tenant, locale/currency and any other public variation.
- Cart, checkout, payment, account, dashboard, preview/editor and personalized responses: bypass shared cache.
- Inventory/price-sensitive information: define a freshness policy and invalidate on relevant mutations; do not let stale cache silently oversell stock or misstate price.

Do not use a blanket cache-everything rule across the application. Never cache authorization-dependent or customer-specific responses in a shared cache. Prefer targeted purge by URL/tag over purging an entire zone, because a full purge creates an origin cache-miss storm.

Cloudflare Cache Rules are available on Free and higher plans; the current docs list 10 Free rules. Tiered Cache is documented as available on all plans and can reduce origin requests by consolidating cache misses. Cloudflare warns that full-cache purges can cause an origin traffic spike. Sources: [Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/), [Tiered Cache](https://developers.cloudflare.com/cache/how-to/tiered-cache/), [Purge everything](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-everything/).

### Scale application compute independently

- Start with a stateless application service that can run more than one replica.
- Put session state in a shared store or signed stateless session; do not rely on in-memory session state when horizontally scaling.
- Add health/readiness checks and graceful shutdown.
- Autoscale on a combination of CPU, memory, request concurrency, latency and queue depth, not CPU alone.
- Keep background workers separate from latency-sensitive web processes.
- Use bounded queues and backpressure; reject or defer non-critical work rather than allowing unbounded memory growth.
- Keep database migrations out of each replica's startup path; run one controlled migration job.
- Use rolling deployments and a rollback path.

A single small VPS is an economical pilot host, not a high-availability architecture. It remains a single point of failure. Before promising uptime, add a second application instance or a documented recovery process, off-host backups, monitoring and tested restores.

### Database protection

- PostgreSQL remains the current preferred relational database target pending source-code and workload validation.
- Use PgBouncer or an equivalent pooling strategy where appropriate; set explicit connection budgets for web, workers, migrations and admin tools.
- Add indexes based on query plans and measured slow queries.
- Avoid N+1 queries and large unbounded catalogue/order queries.
- Use pagination, bounded batch sizes and query timeouts.
- Use read replicas only after read load is measured and the application handles replica lag.
- Separate analytics aggregation from live checkout queries; roll up events asynchronously.
- Backups must be automated, encrypted, off-host and restore-tested. A backup that has never been restored is not a proven recovery plan.
- Establish RPO/RTO targets before choosing backup frequency and HA spend.

### Security and overload controls

- Apply rate limits to login, search, checkout attempts, password reset, public APIs and webhook endpoints; use endpoint-specific limits, not one global cap.
- Use bot and abuse controls for scraping, credential stuffing and denial-of-wallet patterns.
- Validate request sizes, image upload dimensions/types, timeouts and concurrency.
- Use payment-provider webhook signature validation and replay protection.
- Maintain per-tenant and platform-wide kill switches for costly features (AI, bulk messaging, expensive integrations).
- Set account-level spend alerts and hard limits where provider billing supports them. A hard spending limit may protect budget but can also reject legitimate traffic; alerting and graceful degradation are required.

## 4. Cloudflare fit and constraints

Cloudflare Workers Paid is currently documented as a minimum $5/month account charge, with included usage and no additional data-transfer/throughput charges. The Free plan documents 100,000 requests/day and a 10 ms CPU limit; Paid documents up to 5 minutes CPU (default 30 seconds). Memory is 128 MB on both plans. Free subrequests are 50 per request, versus 10,000 on Paid. These are important constraints: a Worker is not an unlimited Node server and CPU-heavy SSR or complex ORM work must be benchmarked. Sources: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

Cloudflare for SaaS is specifically designed for SaaS custom domains. Current plan documentation lists 100 hostnames included, up to 50,000 hostnames on Free/Pro/Business, and $0.10 per additional hostname; confirm whether this pricing/limit applies to our exact hostname configuration and current contract before designing unit economics. Custom hostname setup includes hostname validation and certificate provisioning. Sources: [Cloudflare for SaaS plans](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/plans/), [Cloudflare for SaaS overview](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/), [Create custom hostnames](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/create-custom-hostnames/).

R2 currently documents a 10 GB-month storage free allowance, 1 million Class A operations, 10 million Class B operations and free egress. From Jan 1, 2027, new pay-as-you-go subscriptions use $0.0185/GB-month standard storage; existing subscriptions transition Mar 15, 2027. This is attractive for merchant media, but image transformations, operations, backups and storage growth still need budgets. Source: [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

**Important architecture caution:** Cloudflare custom hostnames and Workers can be an excellent edge layer, but do not assume the current Express/tRPC application can be moved to Workers unchanged. Runtime compatibility, database connectivity, CPU limits, ORM drivers and background processing must be tested. Keep provider-specific logic behind adapters.

## 5. Hosting options and practical cost posture

Current public price snapshots:
- DigitalOcean Basic Droplets list $4/month (512 MiB), $6 (1 GiB), $12 (2 GiB/1 vCPU), $18 (2 GiB/2 vCPU), and $24 (4 GiB/2 vCPU). These include specified transfer allowances; backups, snapshots, managed databases and other services are additional. Source: [DigitalOcean Droplet pricing](https://www.digitalocean.com/pricing/droplets).
- Render lists small paid web compute from $7/month (512 MiB) and 1 CPU/2 GB at $25/month; managed PostgreSQL starts at $6/month for a small instance, with storage, bandwidth and recovery options varying by plan. Free services have limitations and should not host production commerce. Source: [Render pricing](https://render.com/pricing).
- Aiven PostgreSQL lists a $0 free tier (1 CPU, 1 GB RAM, 1 GB storage, no connection pooling) and a $5 developer tier (1 CPU, 1 GB RAM, 8 GB storage); production tiers rise materially. Source: [Aiven PostgreSQL pricing](https://aiven.io/pricing/postgresql).

These prices are not equivalent products. VPS gives low headline cost but makes us responsible for OS updates, firewall, database operations, backups, monitoring, failover, capacity and incident response. Managed platforms cost more but buy operational features. Compare total cost of ownership, not only monthly compute.

**Recommended start:** one small but appropriately sized application host plus a separately backed-up PostgreSQL service, object storage and CDN, with a clear migration path to multiple stateless app replicas. Do not put the production database and all application processes on one tiny VM merely to claim the platform is nearly free. Confirm latency from Nigeria and available regions with real tests.

## 6. Domain sales: reseller vs registrar

### Do not become a registrar initially

Becoming an ICANN-accredited registrar is a different business from reselling domain registrations. It brings accreditation, registry relationships, compliance, abuse handling, operational and financial obligations. Start as a reseller through an established registrar/reseller platform; the upstream provider handles registry connectivity and accredited registrar operations.

ICANN's Registrar Accreditation Agreement contains explicit reseller requirements: the reseller must not claim to be ICANN-accredited, customer registration agreements must include required notices and identify the sponsoring registrar or provide a means to identify it, and the reseller must identify the sponsoring registrar when asked. Source: [ICANN Registrar Accreditation Agreement](https://www.icann.org/en/contracted-parties/accredited-registrars/registrar-accreditation-agreement/registrar-accreditation-agreement-21-05-2009-en).

### Candidates to evaluate

**Openprovider**
- Publicly advertises a REST/OpenAPI integration, free sandbox, 1,200+ TLDs, white-label operations and an ICANN-accredited platform.
- Promotes predictable renewals and portfolio management.
- Obtain a written wholesale price sheet, minimum funding/deposit, supported NGN payment/funding methods, API rate limits, refund rules, domain contact requirements, .ng pricing and support SLAs before selection.
- Source: [Openprovider](https://www.openprovider.com/).

**ResellerClub**
- Offers storefront, control panel and API approaches; current developer portal advertises search, registration, renewal, transfer and management endpoints.
- Published reseller starting prices shown on its site include .com from $13.09/year, .net $13.99, .org $10.99, .io $34.99 and .dev $16.39; these are advertised starting prices, not a guaranteed account-specific quote.
- Confirm API version stability, funding requirements, TLD availability, pricing tiers, local payment/funding, and whether the new REST API covers all lifecycle/DNS actions needed.
- Sources: [ResellerClub API](https://www.resellerclub.com/platform-api), [Developer portal](https://www.resellerclub.com/developer-portal), [reseller pricing](https://www.resellerclub.com/domain-reseller).

**Cloudflare Registrar**
- Cloudflare now documents a Registrar API (beta) for searching availability/pricing and registering supported domains.
- It requires a Cloudflare account, Registrar write token, billing profile and default registrant contact. Do not assume it provides the same multi-customer white-label reseller model as Openprovider/ResellerClub; validate registrant ownership, supported TLDs, account model and domain portfolio separation before considering it.
- It may be useful for domains we own/manage ourselves or as a DNS/edge provider, but should not be selected as the customer-facing reseller backbone without that validation.
- Source: [Cloudflare Registrar API](https://developers.cloudflare.com/registrar/registrar-api/).

### Recommended domain product design

NaijaShop should sell domains as an optional recurring add-on, but customer ownership must be explicit:
- The merchant/customer is the registrant and beneficial owner wherever the registrar workflow supports it; NaijaShop is the reseller/technical manager, not the owner.
- Customer accepts the registration agreement and verifies contact details.
- Store registrar, reseller account, customer, registrant contact, domain, TLD, registration term, paid-through date, auto-renew preference, nameservers, DNS zone, transfer lock and upstream order/status IDs.
- Show registration, renewal, transfer and redemption prices separately. Never promise a cheap first-year price without showing renewal pricing.
- Charge the customer before the upstream renewal deadline with retry and reminder windows; domain expiry can destroy the customer's business email and website.
- Keep renewal funds ring-fenced in financial reconciliation. Do not rely on future subscription revenue to fund domains already sold.
- Handle failed renewal, expired, grace-period, redemption and restore workflows with clear support escalation.
- Provide DNS management, nameserver changes, A/AAAA/CNAME/TXT/MX records, SPF/DKIM/DMARC guidance, domain verification, SSL status and connect-existing-domain flows.
- Support transfer-in and transfer-out; do not lock customer domains to NaijaShop. Domain portability is part of trust.
- Use an adapter interface so a future registrar change does not require rewriting merchant billing or domain UI.
- Maintain audit logs for every registration, renewal, contact update, nameserver change and transfer.

### Domain margin and FX risk

Do not set domain retail prices by adding an arbitrary percentage to the wholesale price. Calculate:
retail price = upstream wholesale + FX buffer + payment processing + tax/compliance cost + support/operations allowance + target margin.

Show NGN pricing to merchants but track the upstream currency and actual FX conversion used. Refresh prices before checkout and before renewals. Avoid absorbing FX changes silently. Domain pricing should distinguish introductory registration from renewal, transfer and premium-domain pricing.

## 7. Capacity model: measure requests, not just merchant count

“1,000 merchants” is not a capacity requirement. One thousand quiet brochure sites can be cheaper than one viral store. Track:

- requests/second and peak concurrent requests, globally and per tenant;
- CDN cache hit ratio and origin requests per second;
- p50/p95/p99 latency by route and tenant;
- 4xx/5xx rate, timeout rate and Worker/runtime errors;
- database active connections, pool wait time, CPU, memory, slow queries and locks;
- queue depth, oldest job age, retry/dead-letter counts;
- checkout success rate, payment webhook lag and duplicate-event rate;
- bytes served, image transformation count, object storage and egress;
- per-tenant AI/API/integration spend.

Use a staged load-test programme before public launch:
1. Baseline a single storefront with representative product/catalogue size.
2. Test many tenants concurrently to verify tenant isolation and shared-resource fairness.
3. Test one tenant receiving a sudden 10x, 25x and 50x burst while other tenants remain active.
4. Test cache cold-start and cache purge/revalidation behaviour.
5. Test checkout and payment callback concurrency separately from cached page views.
6. Test database saturation, queue backlog, app restart, deploy rollback and provider outage.
7. Test recovery from backup and verify RPO/RTO.

The 10x/25x/50x factors are test multipliers, not a claim that the system can already handle them. Set acceptance thresholds from product promises and measured baseline, then increase capacity before ad campaigns or major merchant launches.

## 8. Scale stages and upgrade triggers

| Stage | Architecture posture | Upgrade trigger |
|---|---|---|
| Pilot / first paying merchants | CDN + static/public cache, one modest app host, managed or carefully operated PostgreSQL, object storage, background queue | Any recurring saturation, untested restore, or single-point failure unacceptable for paid merchants |
| Tens to low hundreds of merchants | Separate web and worker processes, connection pooling, dashboards/alerts, per-tenant limits, automated backups, load tests | p95 latency/queue age/DB pool wait breaches SLO during normal or campaign traffic |
| Hundreds to thousands | Multiple stateless app replicas, autoscaling, stronger DB tier, read replicas if measured, distributed queue, cache warming, dedicated observability | Database CPU/IO/connection bottleneck or single-region availability no longer acceptable |
| Thousands to tens of thousands | Regional/edge storefront delivery, partitioning only where measured, tenant workload isolation, formal incident response, tested failover and capacity forecasting | Measured workload or contractual uptime/latency requires multi-region or stronger isolation |
| Large enterprise merchants | Optional dedicated capacity/isolated DB or app pool, custom cache/security controls, premium support/SLO | Merchant workload is materially different from shared multi-tenant baseline |

Do not split into microservices just because merchant count rises. A modular monolith with independent stateless web and worker processes is usually the lower-cost starting point. Extract a service only when load, security boundary, team ownership or failure isolation justifies the operational cost.

## 9. Cost controls and operational guardrails

- Set monthly budgets and alert thresholds per provider and product capability.
- Track infrastructure cost per active merchant and per 1,000 storefront sessions.
- Track storage and media cost per merchant; enforce plan quotas and image optimization.
- Keep analytics event ingestion asynchronous and sample non-critical high-volume events where valid.
- Use CDN caching to reduce origin CPU, database reads and bandwidth.
- Set AI budgets and usage limits independently from website traffic.
- Avoid unlimited media, AI, SMS and WhatsApp on low-price plans.
- Avoid expensive managed services before the workload needs their guarantees, but budget engineering/incident time for self-hosting.
- Never promise unlimited traffic; define fair-use terms, abuse controls and an upgrade path.
- Provide merchant-facing incident status and a platform status page before meaningful paid scale.

## 10. Open decisions / validation checklist

Before selecting vendors or promising capacity:
1. Inspect the actual NaijaShop code and deployment constraints; the repository's Express/tRPC architecture must be validated against any proposed edge runtime.
2. Benchmark a production build with realistic data, cache behaviour and database queries.
3. Run Cloudflare for SaaS custom hostname proof-of-concept, including apex and www setup, TLS issuance, hostname verification and removal.
4. Get reseller quotes from Openprovider and ResellerClub, including .com, .com.ng, .ng, renewals, transfers, redemption, funding, API access and NGN/FX handling.
5. Confirm registrant ownership and ICANN reseller terms in the chosen contract.
6. Decide whether customer-owned DNS remains external or NaijaShop offers managed DNS.
7. Choose RPO/RTO and uptime targets based on the service promise.
8. Test origin capacity and CDN hit ratio from Nigerian networks and major customer geographies.
9. Calculate fully loaded cost at 10, 100, 1,000 and 10,000 merchants using measured sessions, request mix, media, storage and order volumes—not assumed equal usage.
10. Do not move to production until monitoring, alerts, backups, restore test, rate limits, payment idempotency and incident runbooks exist.

## 11. Current recommendation

The most economical credible direction to validate is:

- Cloudflare as DNS/CDN/WAF/edge and custom-domain layer, with Workers only for workloads that fit measured runtime constraints.
- R2 for merchant media with immutable object keys and CDN delivery.
- A stateless application tier that can scale horizontally; keep current Express/tRPC runtime until a measured migration case exists.
- PostgreSQL as the system of record, with pooling, backups and tested recovery.
- Separate background workers and a queue for non-interactive work.
- Openprovider and ResellerClub in a real sandbox/pricing comparison; do not build around Cloudflare Registrar as a reseller until its multi-customer ownership model is proven.
- A provider-neutral domain registrar adapter and customer-owned registrant records from the first domain feature.
- A load-testing and cost-observability programme before increasing marketing spend or making traffic guarantees.

This is a research recommendation, not a guarantee of capacity or a final vendor commitment.
