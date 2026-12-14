# NaijaShop product requirements

## Product promise
Build one coherent, premium, mobile-friendly Nigeria-first AI business management SaaS for small businesses. It must be a functional product experience, not a static landing page or a collection of dead placeholders.

## Required experiences

- Public site: home, benefits, templates, builder demo, pricing, how it works, about, support, registration/login entry points.
- Onboarding: self-service path and assisted setup path with configurable service requests.
- Website builder: distinct industry templates for fashion, footwear, beauty, electronics, food/groceries, retail and salons/services; live desktop/mobile preview; brand controls; sections; publish/unpublish; history; custom domain seam; AI suggestions that wait for approval.
- Merchant workspace: overview, website, products, categories, collections, variants, inventory, orders, customers, payments, deliveries, discounts, marketing, analytics, assistant, WhatsApp, notifications, staff, settings and billing.
- Commerce workflows: products can be selected in a storefront preview and a demo checkout must create a persistent order record visible in the merchant workspace.
- AI assistant: answer record-based business questions and require confirmation before price, inventory, refund or bulk-message actions.
- WhatsApp: official Cloud API architecture represented in UI; demo simulation supports customer conversations and human handover; no unofficial automation; paid-plan/add-on gating.
- Plans: FREE, STARTER, GROWTH, PRO and BUSINESS with centrally defined entitlements editable by admin. Never scatter plan logic across page components.
- Integrations: Paystack, Flutterwave, delivery provider, local delivery zones, webhooks and reconciliation seams; simulated states must be labeled.
- Super-admin: tenant/subscription/usage/plan controls, onboarding requests, cost/system/support/audit views.
- Notifications and support: alerts, tickets, help centre and assistant.
- Architecture: modular monolith, tenant isolation, RBAC, validation, migrations, audit logs, background jobs, webhook verification, rate limiting, monitoring, backups and responsive UI.

## Demo accounts and seeded data

The first release exposes safe demo entry points for:

- super-admin: `admin@naijashop.demo` / `demo123`
- merchant: `owner@solemate.demo` / `demo123`
- storefront: `/store/solemate`

Seeded businesses include SoleMate Footwear, Loom & Line Clothing and Nuru Skin. Demo products, customers, orders, conversations and analytics should be visible immediately without requiring external credentials.

## Honest boundaries

External payment, delivery, WhatsApp and email integrations must not be represented as live without credentials. Use explicit `SIMULATED` labels and document the production credential seams. Estimated gross profit must be visually distinguished from actual recorded revenue. Demo checkout is internal test checkout, not real payment collection.

## Acceptance bar for this milestone

- The public homepage communicates the product and offers paths into pricing, demo merchant workspace, storefront preview and assisted onboarding.
- The merchant workspace is interactive: tabs work, plan upgrade changes visible entitlement state, AI assistant responds, website builder suggestions can be previewed/applied, a demo order can be created and the order appears in the workspace.
- The storefront preview is useful on mobile and desktop.
- No major navigation item is a fake button; unsupported areas explain their state and next step.
- App passes TypeScript checks and HTTP health/routes checks.
