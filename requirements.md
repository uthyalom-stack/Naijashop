# NaijaShop product requirements

## Product promise
Build one coherent, premium, mobile-friendly Nigeria-first AI business management SaaS for small businesses. It must be a functional product experience, not a static landing page or a collection of dead placeholders.

## Required experiences

- Public site: home, benefits, templates, builder demo, pricing, how it works, about, support and registration/login entry points.
- Onboarding: searchable selector backed by the 106-industry directory, with subcategories, an extensible industry administration workflow, and self-service and assisted setup paths.
- Website builder: industry-aware templates, live desktop/tablet/mobile preview, brand controls, editable/ordered/hidden/duplicated sections, image changes, pages, SEO, publishing, revisions, custom-domain seam, reusable blocks and AI suggestions that wait for approval.
- Template library: at least 10 templates per industry, with server-side search, industry/group/subcategory/access/feature filters, sorting, favourites, descriptions, detailed preview, desktop/tablet/390 × 844 mobile preview, live demo, and select actions. The verified catalogue contains 2,120 published records: 20 for each of 106 industries, built from 10 core compositions and 10 additional section structures.
- Merchant workspace: grouped responsive navigation for overview, website, products/services, categories, collections, inventory, orders/bookings, customers/enquiries, payments, deliveries, promotions, marketing, analytics, assistant, WhatsApp, notifications, staff, settings, billing and help/support.
- Industry tools: activate different workflows for products, food menus/hours/reservations/pickup/delivery, salons/services/staff/availability/appointments, real estate listings/enquiries/viewings/agents, hotels/rooms/availability/reservations, professional services/scheduling/enquiries/clients/quotes/invoices, and general operations.
- Commerce workflows: storefront products can be selected in a demo checkout, and the resulting order persists and appears in the merchant workspace.
- AI assistant: answer record-based business questions and require confirmation before price, inventory, refund or bulk-message actions. AI website changes are suggestions until explicitly approved.
- WhatsApp: official Cloud API architecture represented in UI; demo simulation supports customer conversations and human handover; no unofficial automation; paid-plan/add-on gating.
- Plans: FREE, STARTER, GROWTH, PRO and BUSINESS with centrally defined entitlements editable by admin. Never scatter plan logic across page components.
- Integrations: Paystack, Flutterwave, delivery provider, local delivery zones, webhooks, transactional email, custom domains and R2 storage seams; simulated states must be labeled.
- Super-admin: tenant/subscription/usage/plan controls, onboarding requests, cost/system/support/audit views, health and configuration.
- Architecture: modular monolith, tenant isolation, RBAC, validation, migrations, audit logs, background jobs, webhook verification, rate limiting, monitoring, backups and responsive UI.

## Demo accounts and seeded data

The first release exposes safe demo entry points for:

- super-admin: `admin@naijashop.demo` / `demo123`
- merchant: `owner@solemate.demo` / `demo123`
- storefront: `/store/solemate`

Seeded businesses include SoleMate Footwear, Loom & Line Clothing and Nuru Skin. Demo products, customers, orders, conversations and analytics should be visible immediately without requiring external credentials.

## Honest boundaries

External payment, delivery, WhatsApp, email, storage and custom-domain integrations must not be represented as live without credentials. Use explicit `SIMULATED` labels and document production credential seams. Estimated gross profit must be visually distinguished from actual recorded revenue. Demo checkout is internal test checkout, not real payment collection. The public preview may use localStorage for isolated demo-only interactions. Authenticated merchant workspaces use PostgreSQL-backed records, verified account access, tenant isolation, RBAC, audit logs and ordered migrations. External integrations still require real provider credentials and staging verification.

## Acceptance bar for this milestone

- The public homepage communicates the product and offers paths into pricing, demo merchant workspace, storefront preview, template library and assisted onboarding.
- The merchant workspace is interactive: tabs work, plan upgrade changes visible entitlement state, AI assistant responds from demo records, website builder suggestions can be previewed/applied, a demo order can be created and the order appears in the workspace.
- The storefront and template previews are useful on mobile and desktop.
- No major navigation item is a fake button; unsupported areas explain their state and next step.
- Phase 1 foundation: clean and upgrade PostgreSQL migrations; isolated environment configuration; business profile and service-location persistence; optional onboarding fields; account suspension/recovery; staff deactivation/reactivation; tenant-authorized private file downloads; workspace breadcrumbs and loading/empty/success/error states.
- Phase 2 marketplace: administrator-managed industry directory; featured/popular/recent/related discovery; server-paginated template search and filtering; persisted favourites; interactive device previews; backend premium-template gating; template archive/restore/versioning; safe published-site snapshots; and a structured Phase 3 builder handoff.
- App passes TypeScript checks, Vitest tests, Playwright Phase 1 browser E2E, HTTP health/routes checks and production build.
