# NaijaShop Competitive Intelligence

**Research programme:** ongoing  
**Round 1 date:** 17 December 2026  
**Scope:** product architecture, commerce extensibility, shipping, integrations, merchant operations, AI and Nigerian-market fit.

## Purpose

Use public product behaviour, official developer documentation, open-source code and observable workflows to understand how leading commerce and website platforms solve real problems. Translate useful capabilities into original NaijaShop implementations. This is capability research, not copying proprietary source code, private APIs or protected assets.

Each finding must be labelled as:
- **Verified:** supported by official documentation or directly observable product behaviour.
- **Observed:** seen in a public product workflow, but internal implementation is not known.
- **Hypothesis:** a possible implementation inferred from available evidence; validate before committing architecture.
- **Decision:** an explicit NaijaShop choice.

## Research rules

1. Inspect the actual merchant and customer workflow, not just marketing feature lists.
2. Prefer official API references, developer docs, changelogs, public repositories and reproducible product tests.
3. Record source URLs, date checked, evidence level, constraints and implications.
4. Separate product capabilities from what is available on each competitor plan or geography.
5. Never assume a provider supports multi-tenant SaaS use merely because it offers an API. Confirm account ownership, credential model, terms, billing and data responsibilities.
6. For each adopted capability, define data model, server contract, UI, permissions, failure states, observability and acceptance tests.
7. Revisit the benchmark during every development phase and after major competitor releases.
8. Do not add infrastructure or dependencies solely to imitate a competitor. Fit decisions to NaijaShop's Nigeria-first requirements and operating-cost constraints.

## Round 1 — platform architecture findings

### Shopify

**Verified**
- Shopify apps authenticate and receive authorization on behalf of individual merchant stores; access is scope-limited. The official app guidance recommends managed installation and token exchange for supported app types.
- Shopify Functions can run custom backend logic in purchase flows, including custom delivery options, discounts and cart/checkout validation.
- Winter '26 and Fall '26 product announcements highlight Sidekick-assisted workflows, app generation, workflow automation, analytics and agentic commerce surfaces.

**NaijaShop implications**
- Third-party integrations need explicit installation/connection state, scoped credentials and per-merchant authorization where the provider's model requires it.
- Checkout customizations should be narrow, deterministic and fast; they should not turn checkout into a slow general-purpose workflow.
- AI should progress from chat-only assistance toward controlled, permission-aware actions, with previews/approvals for sensitive operations.
- Product and policy data should be structured well enough to support discovery in external AI shopping channels over time.

**Sources**
- https://shopify.dev/docs/apps/build/authentication-authorization
- https://shopify.dev/docs/api/functions/2026-01
- https://shopify.dev/docs/apps/build/checkout/technologies
- https://www.shopify.com/editions/winter2026
- https://www.shopify.com/editions/fall2026

### Wix

**Verified**
- Wix eCommerce exposes APIs for carts, checkout, abandoned checkout recovery, discounts, recommendations, orders and fulfillment.
- Wix service plugins let external backend code participate at defined decision points such as shipping-rate calculation, additional fees, checkout validation and payment processing. Wix calls the plugin during its own flow and expects a defined request/response contract.
- Wix Headless separates the business backend and management dashboard from the customer-facing frontend; multiple frontends can use the same business data and business solutions.
- Wix's current AI direction combines conversational site generation/editing with direct visual editing.

**NaijaShop implications**
- Design an internal integration contract for shipping, payment, tax/fees and checkout validation. Provider adapters should implement the contract; checkout should not contain provider-specific branching.
- Keep the storefront renderer separate from business records and commerce services.
- A single merchant business should eventually be able to expose the same catalog/services to a website, mobile experience and other channels without duplicating business data.
- AI-generated edits should be reviewable, reversible and constrained by the same permissions as manual edits.

**Sources**
- https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/introduction
- https://dev.wix.com/docs/overview/extensions-framework/backend-extensions/service-plugins
- https://dev.wix.com/docs/go-headless/get-started/about-wix-headless
- https://dev.wix.com/docs/overview/ai-the-wix-platform/ai-on-the-wix-platform
- https://www.wix.com/blog/what-is-wix-harmony

### Ecwid

**Verified**
- Ecwid provides REST APIs for store data, orders, customers, products, discounts, payment and shipping methods, plus storefront customization.
- Ecwid documents online shipping-rate integrations, public/private apps, site templates and webhooks.

**NaijaShop implications**
- Treat shipping and payment as installable/configurable capabilities, not fixed assumptions baked into a theme.
- Build a stable app/integration boundary so future third parties can extend a merchant's store.
- Storefront customization and store data management should remain separate responsibilities.

**Sources**
- https://docs.ecwid.com/api-reference
- https://docs.ecwid.com/ecwid-api-features
- https://developers.ecwid.com/build-apps

### BigCommerce

**Verified**
- BigCommerce separates store-management APIs from storefront APIs.
- Its storefront APIs support carts and checkout operations; the GraphQL Storefront API supports shipping-cost determination and shipping-method selection.
- Multi-storefront checkout must preserve the correct storefront/channel association.

**NaijaShop implications**
- Preserve explicit storefront/channel identity when a merchant has multiple sites, locations or sales channels.
- Keep public shopper-facing operations distinct from privileged merchant administration.
- Make channel attribution part of order, cart and analytics design rather than adding it later.

**Sources**
- https://docs.bigcommerce.com/developer/api-reference/about-our-apis
- https://docs.bigcommerce.com/developer/api-reference/rest/storefront/overview
- https://docs.bigcommerce.com/developer/docs/admin/checkout-and-cart/custom-checkouts/graphql-storefront
- https://docs.bigcommerce.com/developer/docs/admin/multi-storefront/api-guide

### WooCommerce

**Verified**
- WooCommerce is an extensible open-source commerce platform with extension, theme, REST API and shopper-facing Store API surfaces.
- Webhooks notify external systems about resource events such as product, order, coupon and customer changes; webhook delivery can be paused or disabled after failures, and signatures can be used to verify payload authenticity.

**NaijaShop implications**
- Define an event catalogue and reliable webhook delivery model, including signing, retries, idempotency, failure logs and replay.
- Keep extension points modular; avoid a single large integration service.
- Use open-source implementations as learning material where licences permit, but do not transplant code without licence and security review.

**Sources**
- https://developer.woocommerce.com/docs/
- https://developer.woocommerce.com/docs/apis/rest-api/
- https://developer.woocommerce.com/docs/apis/rest-api/v3/webhooks/

### Bumpa

**Verified from its public API site**
- Bumpa advertises an Africa-focused commerce API spanning storefronts, products, inventory, locations, orders, customers, analytics and webhooks.
- Its API site describes bearer-token access and event subscriptions such as order creation, payment receipt, low inventory and customer creation.
- Its public site describes a Bumpa MCP concept using OAuth and scoped merchant consent for AI assistants. The page labels the MCP early access/testing; individual tools have differing availability.

**NaijaShop implications**
- This is a close local benchmark for the integrated merchant operating system, not merely a storefront builder.
- Inventory should account for multiple locations; stock deductions should follow confirmed sale/order rules.
- Analytics should use consistent underlying business events and support location/channel filters.
- AI integrations should use scoped, auditable access rather than exposing broad merchant credentials.

**Caution**
- The public API page contains mixed version references (v0.5 and v1) and some capabilities are marked early access or forthcoming. Confirm current API version, production availability, rate limits and commercial terms before integrating.

**Sources**
- https://www.bumpa.io/
- https://www.getbumpa.com/

## Round 1 — shipping architecture finding

**Verified**
- Shipbubble describes its API as an integration for ecommerce platforms, storefronts, marketplaces and other systems. It advertises address validation, rate calculation, multi-carrier labels and unified tracking.
- Shipbubble's getting-started documentation requires an account, API key and enabled API access. It says API keys are privileged and must remain server-side. It also states that API use is limited to shipping from the account's country of origin and that applications accepting orders from multiple countries need a separate account and key for each country.

**Not yet verified**
- Whether Shipbubble permits one platform-owned account/key to create and manage shipments for many unrelated NaijaShop merchants.
- Whether the platform must use merchant-owned accounts, subaccounts, delegated authorization or a commercial partner arrangement.
- How billing, pickup ownership, liability, refunds and carrier claims work in a multi-tenant arrangement.

**Decision**
- NaijaShop should define a provider-neutral shipping contract and adapters. Do not assume the central-account model is allowed until Shipbubble confirms it in writing.
- Keep credentials encrypted and server-side; never expose provider keys to storefront JavaScript.
- Each merchant must have explicit pickup origin(s), package dimensions/weight, service preferences and a fallback delivery method.
- Checkout rate lookup should have bounded timeouts, cache carefully where safe, handle unavailable couriers and preserve the quote used at order placement.
- Booking, label generation, tracking updates, cancellation and failure recovery belong to the order-fulfillment workflow, not the checkout request.

**Sources**
- https://shipbubble.com/developers
- https://docs.shipbubble.com/
- https://docs.shipbubble.com/get-started

## Early NaijaShop architecture recommendations

These are research recommendations, not claims that the features are already implemented.

1. **Commerce core:** one canonical product/service, cart, checkout, order and fulfillment domain with tenant and storefront/channel context.
2. **Provider adapters:** normalized contracts for payment, shipping, email, WhatsApp, storage and domain providers.
3. **Merchant connection registry:** provider, tenant, connection state, encrypted credential reference, scopes, health, last verification and disconnect/reconnect lifecycle.
4. **Event-driven operations:** durable outbox/event records for order paid, stock adjusted, shipment booked, shipment status changed, refund completed and customer notified.
5. **AI action layer:** read tools and write tools separated; tenant-scoped authorization; confirmation for sensitive actions; audit trail and reversible changes where possible.
6. **Industry capability registry:** industry templates select capabilities and workflows from reusable modules rather than hardcoding an entirely separate application per industry.
7. **Plan entitlements:** centralized feature and usage limits enforced server-side, not only hidden in the UI.
8. **Operational resilience:** idempotency, retry policies, provider health, rate limits, audit logs, monitoring, backup/restore and clear simulated-vs-live status.

## Repository alignment notes (checked 17 December 2026)

Repository: https://github.com/uthyalom-stack/Naijashop  
Source of truth: GitHub, branch `main`. Cloudflare deployment remains deferred.

- Open PR #37 is titled **Phase 2 — Complete industry template marketplace and CMS**. It is not merged at the time of this research snapshot.
- The repository README describes a React/Vite + Express/tRPC + Drizzle modular monolith and PostgreSQL target.
- The current `architecture.md` describes an earlier Manus-exported MySQL transition and demo/localStorage fallback, while `README.md` and `requirements.md` describe PostgreSQL-backed authenticated workspaces and more complete production boundaries.
- This is a documentation consistency gap. Before making architecture changes, reconcile the canonical runtime/database/tenancy description with the actual source and open PRs. Do not assume the docs alone prove a feature is implemented or production-ready.
- Research documentation is kept on a separate branch so it does not interfere with the in-flight feature PR.

## Next research rounds

- **Round 2 — Website builder and templates:** Wix Harmony/Studio, Webflow CMS/Designer, Shopify themes/sections, Ecwid Instant Site, editor data model, responsive constraints, undo/versioning, reusable sections and publishing.
- **Round 3 — Merchant operations:** Bumpa, Odoo, Shopify, Ecwid and WooCommerce inventory, locations, POS, CRM, staff permissions, bookings, invoices and analytics.
- **Round 4 — Payments and delivery in Nigeria:** Paystack, Flutterwave, Shipbubble, GIG Logistics, Kwik and other verifiable providers; credential ownership, account models, fees, webhooks, settlement and failure handling.
- **Round 5 — AI and automation:** Shopify Sidekick, Wix AI/Aria, Bumpa MCP, agent permissions, workflow builders, approvals, usage controls and cost containment.
- **Round 6 — SaaS platform operations:** tenant isolation, plans, usage metering, app ecosystems, domain provisioning, observability, backups, security and reliability.

## Change log

- 2026-12-17: Initial competitor architecture, commerce extensibility, shipping and African-market findings recorded.
