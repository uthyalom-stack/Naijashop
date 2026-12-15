# Phase 1 acceptance tracker

This document is the working acceptance checklist for Phase 1. Phase 2 must not begin until every required item is either implemented and verified or explicitly classified as a deliberate product decision.

## 1.1 Platform architecture
- [x] PostgreSQL-backed business, user and operational records.
- [x] Versioned schema migrations and clean-database migration checks.
- [x] Business ownership and active membership access checks.
- [x] Server-side tenant checks on business-scoped procedures.
- [x] Business audit events for key business and team changes.
- [ ] Add cross-tenant negative integration tests for every sensitive router.
- [ ] Add database-backed rate limiting for multi-instance deployments.

## 1.2 Business onboarding
- [x] Self-service and assisted setup paths.\n- [x] Business contact email, phone, address, city and state persisted for both setup paths.
- [x] Industry and business-type selection.
- [x] Business contact email and phone.
- [x] Street address, city and state.
- [x] NGN and Africa/Lagos defaults.
- [x] Draft restoration after browser refresh.
- [x] Persisted business workspace and free-plan assignment.
- [x] Add a server-side onboarding draft for cross-device continuation.
- [ ] Add explicit onboarding completion status and guided checklist.

## 1.3 Authentication and account management
- [x] Local account registration and login.
- [x] Email verification for new password-based accounts.
- [x] Single-use, hashed, expiring verification tokens.
- [x] Password reset with single-use, hashed, expiring tokens.
- [x] Generic password-reset responses to prevent account enumeration.
- [x] Resend verification flow.
- [x] Personal display-name editing.
- [x] Password change with current-password verification.
- [x] Sign out.
- [x] Add session versioning/revocation for password changes and sign-out-all.
- [ ] Add optional MFA / authenticator app support.
- [ ] Add verified email-change workflow.

## 1.4 Merchant dashboard foundation
- [x] Responsive mobile rail, menu trigger and scrim.
- [x] Active business switcher for multiple workspaces.
- [x] Authenticated user and business identity in workspace navigation.
- [x] Separate personal account and business settings.
- [ ] Replace remaining decorative/inert dashboard controls with real workflows.
- [ ] Add notification centre and global search.

## 1.5 Staff and business roles
- [x] Owner, manager, staff and viewer access levels.
- [x] Viewer write restrictions enforced on the server.
- [x] Email invitations with cryptographically random, hashed, single-use tokens.
- [x] Seven-day expiry, revoke and email-matched acceptance.
- [x] Invitation acceptance preserved through email verification.
- [x] Staff-seat limits include active members and pending invitations.
- [x] Team member role changes, removal and audit history.
- [ ] Add configurable per-module permission overrides beyond the role matrix.

## 1.6 Files and media
- [x] Product image upload with file size, MIME and signature validation.\n- [x] Reusable business media upload with tenant-scoped object keys and asset metadata.
- [x] Tenant-scoped object keys and public R2 storage adapter.
- [x] Add reusable business asset upload endpoints for logos, banners and website media.
- [ ] Add image compression, thumbnail generation and storage usage accounting.
- [x] Add tenant-scoped media library listing, archive and URL copying. Replace/delete usage references remain for builder integration.

## Verification requirements
- [x] CI applies all migrations to a clean PostgreSQL database.
- [x] TypeScript check.
- [x] Automated unit tests.
- [x] Production build.
- [ ] Browser end-to-end coverage for registration, verification, password reset, onboarding, team invitation, business switching and tenant isolation.
- [ ] Verify Resend and R2 against configured real credentials.
- [ ] No Cloudflare deployment until explicitly authorized.

