# Platform foundation — current implementation

NaijaShop is a TypeScript modular monolith using React + Vite, Express, tRPC, Drizzle ORM and PostgreSQL. The product is developed in GitHub. No Cloudflare account, DNS zone, R2 bucket or production hosting has been provisioned as part of this repository work.

## Canonical data model

PostgreSQL is the source of truth. Checked-in Drizzle migrations are applied in CI to a clean PostgreSQL 16 database.

Core records include:
- users, businesses and businessMembers for accounts, tenant ownership and membership;
- products, customers and services for tenant catalogues and operations;
- orders and orderItems for transactional order records and immutable product/price/weight/option snapshots;
- bookings for appointment workflows;
- inventoryTransactions for auditable stock movements;
- paymentAccounts, payments and paymentEvents for merchant-owned Paystack accounts and webhook reconciliation;
- storefrontSettings and storefrontRevisions for editable drafts, published storefront content and rollback;
- subscriptionPlans, subscriptions and subscriptionRequests for central plans and tenant entitlements;
- aiUsage and auditLogs for usage metering and accountability.

## Implemented server workflows

- Self-hosted email/password authentication; no Manus OAuth is required for the local auth path.
- Tenant-scoped business onboarding and profile settings.
- Tenant-authorized product, customer, service, order and booking APIs.
- Order line snapshots, inventory adjustment and fulfilment transitions.
- Merchant-owned Paystack credentials encrypted at rest, payment initialization and webhook verification.
- Persistent storefront drafts, publishing, revision history, public catalogue reads and guest order requests.
- Subscription plan management, merchant plan requests, product limits and AI token allowances.
- Record-grounded Naija AI responses with per-business usage records.

## Shipping work in progress

The storefront checkout now captures pickup/delivery choice, Nigerian delivery address and instructions. Products carry packaged weight, and orders snapshot the weight used at the time of purchase. Product option groups are validated and selected values are stored on order lines.

This is not yet a live Shipbubble integration. Address validation, live courier rates, quote selection, wallet charging, shipment labels and tracking must remain unavailable until the provider adapter is implemented and a merchant's credentials are configured and tested.

## External integration boundaries

Do not represent an integration as live merely because its UI or configuration seam exists:
- Paystack: server integration exists; each merchant must supply valid test/live credentials and complete verification.
- Shipbubble: address and weight data are persisted; live API integration is still outstanding.
- WhatsApp: official Cloud API only; current conversation UI/demo is not a live messaging connection.
- Flutterwave, R2 media storage, transactional email, custom domains and background job processing require implementation and credentials before production use.
- Cloudflare DNS/proxy/R2 and VPS deployment are architectural targets only; no production deployment is claimed.

## Migration and verification rules

1. Never use `db:push` as a production migration strategy.
2. Add a numbered, checked-in SQL migration and journal entry for every schema change.
3. Verify the full migration chain from an empty PostgreSQL database in CI.
4. Add tenant-isolation and transaction tests for every new business workflow.
5. Do not store API keys in source, client code, or plain-text database columns.
6. Do not claim a live external action unless its credentials, API response and resulting record have been verified.
