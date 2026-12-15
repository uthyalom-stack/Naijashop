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


## Phase 1 team management update

The PostgreSQL team-invitation migration adds secure, single-use invitations. Invitation tokens are generated with cryptographically secure randomness; only SHA-256 hashes are stored. Invitations expire after seven days, can be revoked, and can only be accepted by an authenticated account whose email matches the invitation. The raw token is delivered only by email.

Team access uses four workspace roles:
- admin: reserved for platform-level administration; workspace owners retain ultimate business ownership.
- manager: can perform normal workspace operations and administer team membership.
- staff: can perform normal workspace operations.
- viewer: read-only workspace access.

The business owner is represented by the business owner relationship and cannot be demoted or removed through team membership APIs. Active members and pending invitations both consume the plan's staff-seat allowance. Team changes and invitations are written to the business audit log.

Invitation delivery requires RESEND_API_KEY, RESEND_FROM_EMAIL and APP_URL (or APP_DOMAIN). If email delivery fails, the invitation record is removed so the workspace does not show an invitation that was never delivered.


## Account controls

Authenticated merchants can update their account display name and change their password after confirming the current password. Password changes are re-hashed with salted scrypt; email addresses remain read-only until a dedicated verification flow is implemented. Business profile settings remain separate from personal account settings.


## Onboarding and workspace navigation

The self-service onboarding form now persists an in-progress draft in the current browser so a refresh does not discard the business name, contact email or selected setup path. A successful onboarding submission clears the draft. Merchants with multiple workspaces can switch the active business from the dashboard top bar; the selection is retained in the browser. The dashboard identity now uses the authenticated account and selected business rather than the original SoleMate demo identity.


## Email verification and password recovery

New password-based accounts must verify their email address before login. Verification and password-reset tokens use cryptographic randomness, are stored only as SHA-256 hashes, are single-use and time-limited. Verification links expire after 24 hours; password-reset links expire after one hour. Password-reset responses do not reveal whether an email address exists. Existing accounts are marked verified by the migration to avoid locking out previously registered users. Email delivery uses Resend with APP_URL/APP_DOMAIN. Invitation tokens are preserved through verification so invited teammates can finish accepting their workspace access.


## Business contact and location profile

Business onboarding and settings now persist a contact email, business phone, street address, city and state for both self-service workspaces and assisted setup requests. These fields are editable independently of the account owner's login email. The selected business retains NGN currency and the Africa/Lagos timezone defaults.


## Session revocation and media library

Local sessions now carry a session-version claim. Password changes, password resets and sign-out-all increment the user's session version, invalidating previously issued sessions. Existing session tokens without a version are treated as version zero so the migration does not unexpectedly log out existing users. A new tenant-scoped media library supports logo, hero, website and general image assets, with file-signature validation, 5 MB limits, R2 object keys scoped to the business, audit events, listing and archive operations.
