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


## Phase 1 foundation hardening (December 2026)

The workspace foundation now includes server-enforced per-module access rules. Team members can be granted or denied read and edit access for products, orders, customers, bookings, inventory, storefront, team, analytics, settings, media, assistant, communications, payments, delivery, billing, support and notifications. Owners and managers administer these overrides; server procedures enforce them rather than relying on hidden UI controls.

Authentication security includes database-backed per-IP/per-route throttling, session-version revocation, TOTP authenticator MFA with encrypted pending/active secrets and hashed one-time recovery codes, and a verified email-change flow. Password changes, password resets, MFA disablement and sign-out-all invalidate existing sessions.

Onboarding drafts are stored server-side for cross-device continuation, including the selected industry and business type. Business creation records the initial onboarding completion timestamp, and the merchant overview provides a guided checklist. The merchant navigation now has a working workspace switcher, global record search, notification centre, collapsible rail and functional support shortcut.

The notification centre stores notifications per business member and supports unread counts, mark-read and mark-all-read. New public storefront order requests, merchant-side order creation and order status changes notify other active workspace members. Authentication and public checkout throttling use shared PostgreSQL rate-limit buckets rather than per-process memory.

The business media library supports logo, hero, website and general image assets. The browser resizes images to a 2,000 px maximum edge and WebP-compresses before upload. The API validates content signatures, enforces a per-business storage quota (default 250 MiB, configurable with `BUSINESS_MEDIA_LIMIT_BYTES`), counts archived objects until permanent deletion, and audits upload/archive/delete events. R2 deletion uses the storage adapter's public/private key routing.

## Phase 1 automated verification

CI applies all Drizzle migrations to a clean PostgreSQL database, runs TypeScript checks, Vitest security and unit tests, builds the production app, and runs a Playwright browser suite on Ubuntu 24.04. The browser suite uses an isolated mock Resend-compatible endpoint so registration verification, invitations, email changes and password resets can be exercised without production mail credentials. R2 storage behavior is covered with a mocked S3/R2 adapter in unit tests.

Real Resend and R2 credentials are not stored in the repository and were not available to this GitHub-only implementation session. They must be smoke-tested once production secrets are supplied. Cloudflare deployment remains intentionally out of scope until explicitly authorized.
