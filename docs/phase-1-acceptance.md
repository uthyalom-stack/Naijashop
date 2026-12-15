# Phase 1 acceptance tracker — platform foundation

Phase 1 is the foundation gate for every later product phase. The work is implemented on this branch; Phase 2 must remain blocked until the latest CI run passes and this tracker is reconciled against the final code.

## 1.1 Platform architecture and tenant security

- [x] PostgreSQL-backed user, business and operational records.
- [x] Versioned Drizzle migrations; CI applies the complete migration chain to a clean PostgreSQL database.
- [x] Business ownership and active membership checks.
- [x] Tenant-scoped reads and writes across catalogue, orders, customers, bookings, inventory, media, team, payments, delivery, billing, communications, assistant and support routers.
- [x] Explicit per-module read/write overrides for workspace members, enforced on the server.
- [x] Negative tests for cross-tenant access, inactive workspaces, read restrictions and write restrictions.
- [x] Shared PostgreSQL-backed authentication rate limits; limits are consistent across multiple app instances.
- [x] Audit records for key business, team and media changes.

## 1.2 Business onboarding and workspace lifecycle

- [x] Self-service and assisted setup paths.
- [x] Industry and business-type selection.
- [x] Business contact email, phone, street address, city and state.
- [x] NGN currency and Africa/Lagos timezone defaults.
- [x] Browser-refresh and cross-device onboarding draft restoration.
- [x] Persisted onboarding completion timestamp for created business workspaces.
- [x] Guided merchant setup checklist for products, storefront, payments and team.
- [x] Business switching when an account has multiple workspaces.
- [x] Draft cleanup after successful onboarding.

## 1.3 Authentication and personal account security

- [x] Local email/password registration and login.
- [x] Single-use, hashed, expiring email verification tokens.
- [x] Single-use, hashed, expiring password-reset tokens.
- [x] Generic password-reset responses to reduce account enumeration.
- [x] Resend verification flow.
- [x] Personal display-name editing and password change.
- [x] Session versioning; password changes, resets and sign-out-all revoke previous sessions.
- [x] Optional TOTP authenticator MFA with encrypted secrets and one-time recovery codes.
- [x] MFA challenge during login, including one-time recovery-code consumption.
- [x] Verified email-change flow requiring the current password and confirmation of the new address.
- [x] Sign out and sign out of all devices.

## 1.4 Merchant dashboard foundation

- [x] Responsive mobile navigation, scrim and collapsible desktop rail.
- [x] Active business identity and workspace switcher.
- [x] Working global search across products, orders and customers, respecting module permissions.
- [x] Persistent notification centre, unread state and mark-read controls.
- [x] New-order and order-status notifications for other workspace members.
- [x] Guided setup checklist.
- [x] Dashboard controls either perform their advertised action or are rendered as non-interactive preview decoration; no inert buttons remain in the merchant dashboard.

## 1.5 Team and business roles

- [x] Owner, manager, staff and viewer roles.
- [x] Server-enforced read/write access rules.
- [x] Per-module read and edit permission overrides.
- [x] Email invitations with random, hashed, single-use tokens.
- [x] Invitation expiry, revocation, email-matched acceptance and audit history.
- [x] Plan staff-seat limit enforcement.
- [x] Team member role and permission management.

## 1.6 Business media foundation

- [x] Product and business asset uploads with MIME and file-signature validation.
- [x] Tenant-scoped R2 object keys and public storage adapter.
- [x] Browser-side image resizing and WebP compression before upload.
- [x] Per-business storage quota and usage accounting, including archived assets.
- [x] Media library with listing, URL copy, archive, replace and permanent delete.
- [x] Audit events for upload, archive and delete.

## Verification and release boundary

- [x] Clean PostgreSQL migration test.
- [x] TypeScript check.
- [x] Vitest unit and security regression tests.
- [x] Production build.
- [ ] Latest full CI run, including the browser E2E suite, must pass before Phase 1 is closed.
- [x] Browser E2E coverage added for registration, email verification, login, cross-refresh onboarding drafts, multiple workspaces and switching, team invitation/acceptance, TOTP MFA, verified email change and password reset. The latest run must pass before this item is considered verified.
- [x] Resend and R2 adapters are covered with isolated integration tests; the browser E2E suite uses a local mock mail endpoint.
- [ ] Real Resend and R2 credentials must be smoke-tested when the production secrets are supplied. No production credentials were available to this GitHub-only build session.
- [x] Cloudflare deployment and integration are deliberately excluded at this stage, as instructed. No production deployment is part of Phase 1.

## Phase 1 closure rule

Do not begin Phase 2 until the latest branch head has a green CI result, including browser E2E. Real-provider credential checks are a pre-deployment gate and must be performed once the production secrets are made available; they are not a reason to deploy Cloudflare early.
