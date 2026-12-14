# Platform foundation — database-backed tenant operations

This additive migration introduces the first persistent business-domain layer while preserving the existing OAuth users table and MySQL/Drizzle runtime.

## Tables
- businesses: tenant root, owner, industry, locale and lifecycle.
- businessMembers: explicit staff membership and role boundary.
- products, customers, services: business-owned operating records.
- orders, bookings: commerce and service workflow records.
- auditLogs: actor-attributed events for business mutations.

## API
Authenticated tRPC routers expose create/list operations for businesses, products, customers, services, orders and bookings. Every tenant-scoped list/write checks that the signed-in user owns the business or has an active membership. Customer and service references are checked against the same business before an order or booking is accepted.

## Apply the migration
Back up the configured MySQL database first, then run `pnpm db:migrate`. Do not run `pnpm db:push` against production. This migration is additive and does not rewrite the existing users table.

## Current limits
- Existing demo UI still uses its localStorage demo adapter; this API foundation does not make demo screens production-persistent until they are wired to these procedures.
- Staff invitations, fine-grained permission policies, inventory movement ledgers, order line items, payment webhooks, subscriptions, background jobs and external integrations remain separate vertical slices.
- No payment is captured and no WhatsApp message is sent by these procedures.

All hand-authored SQL migrations use Drizzle statement-breakpoint markers and are applied to a clean MySQL 8.4 service in CI before code checks.
