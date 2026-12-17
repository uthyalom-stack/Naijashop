# Pilot deployment: VPS + Cloudflare

This repository is being moved away from its Manus-managed preview environment. Do not treat the preview as production.

## Target layout

- One VPS for the pilot.
- Docker Compose runs the NaijaShop Node application, PostgreSQL and Caddy.
- Cloudflare DNS proxies the public hostname to the VPS.
- Cloudflare R2 is the durable object store for customer media and encrypted off-server backups.
- Do not expose PostgreSQL or the Node application port publicly. Only Caddy's 80/443 ports are published.
- Use separate VPS/project/database credentials for staging and production.

## Before provisioning

1. Choose a VPS after comparing current checkout prices, region, SLA, support, backup restore and payment options. The feasibility report's November 2026 prices are planning references, not live quotes.
2. For initial staging/load tests, evaluate one 2 vCPU / 4 GB instance. For a pilot that runs app + PostgreSQL + Redis/workers together, the report recommends considering 4 vCPU / 8 GB. Measure before upgrading.
3. Install Docker Engine and the Compose plugin; configure firewall to allow SSH and web traffic only.
4. Create a strong unique PostgreSQL password and application secrets. Generate the session secret with `openssl rand -base64 48`. Set `SUPER_ADMIN_EMAIL` before the first account is registered so that account receives platform-admin access. Set `SESSION_COOKIE_SAME_SITE=lax` for the first-party VPS domain. Put all values in server-side `.env`; do not commit them.
5. Configure Caddy's hostname and a valid origin certificate. Use a Cloudflare Origin Certificate or a validated ACME DNS challenge. Store private key material only on the VPS with restrictive permissions; never commit it.
6. In Cloudflare DNS, point the application hostname at the VPS and enable proxying. Set SSL/TLS mode to **Full (strict)**. Restrict origin ingress to Cloudflare IP ranges where operationally practical.
7. Start the stack with `docker compose up -d --build`.

## Accounts and authentication

The app supports self-hosted email/password registration and login, email verification, password reset, session revocation, optional authenticator MFA, platform account suspension/reinstatement and an account-recovery request path. Passwords are stored as salted scrypt hashes; sessions are signed with `SESSION_SECRET` and use HTTP-only secure cookies. Set `SUPER_ADMIN_EMAIL` before creating the first platform administrator. Configure and verify real email delivery before opening registration broadly.

## Database

The canonical pilot database is PostgreSQL. Run reviewed Drizzle migrations before starting the app. Do not use `drizzle-kit push` against production. Before moving any existing preview or managed database records, inventory them, export them, import into PostgreSQL and compare row counts and relationships. No live database is deleted as part of this repository change.

## R2 and backups

Create two R2 buckets: a public-media bucket with a Cloudflare custom domain for `public/` storefront assets, and a separate private-files bucket with no public domain for private uploads and encrypted backups. Never put private documents or backups in the bucket exposed through a public custom domain. Configure S3-compatible access through server-side secrets only. Store uploads by opaque object key; keep ownership, tenant and metadata in PostgreSQL. Configure lifecycle/retention deliberately. Generate an age identity with `age-keygen -o backup-age-identity.txt`; place the private identity offline, and copy only the `# public key:` value into `BACKUP_AGE_RECIPIENT` on the server.

Backups must be encrypted before upload, kept outside the VPS and periodically restored into an isolated database. VPS snapshots alone are insufficient. The repository includes `ops/backup-postgres-to-r2.sh` and `ops/restore-postgres-from-r2.sh`; install Docker and `age`, set `BACKUP_AGE_RECIPIENT`, and schedule the backup script with cron (for example, nightly). Keep the age private identity offline or in a separate secure location. Set `BACKUP_OBJECT_KEY` and a separate `RESTORE_DATABASE` when rehearsing restores. The backup job and restore rehearsal remain a release gate; do not claim backups are operational until an end-to-end restore has passed.

## AI and email providers

Set `AI_API_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_IMAGE_MODEL` and `AI_TRANSCRIPTION_MODEL` for an OpenAI-compatible provider or gateway. This keeps chat, image generation and transcription provider-neutral. Audio transcription accepts files hosted on the configured public R2 media domain only. Track token/image spend by tenant before enabling AI on paid plans. Owner notifications use Resend; set `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL` and `PLATFORM_OWNER_EMAIL` when email is configured. Direct Google Maps calls use `GOOGLE_MAPS_API_KEY`; restrict that key to the required APIs and the server origin/IP. `LEGACY_MANUS_API_URL` and `LEGACY_MANUS_API_KEY` are optional compatibility settings for old helper modules, not required by the core product paths.

## Current blockers before public production

- Replace the remaining Manus OAuth dependency with a self-hostable authentication/session flow or a deliberately selected provider.
- Complete any remaining migration of data out of the Manus preview and rehearse production rollback. CI now verifies clean installs, repeat migration and upgrades from the previous PostgreSQL schema.
- Configure production R2 public/private buckets and credentials, then test public image uploads, private PDF downloads, backup encryption and an off-site restore. The private-file authorization path is implemented but not yet verified against live R2 credentials.
- Add Redis/BullMQ with the background-job implementation; verify retries/idempotency for webhooks and notifications.
- Configure real provider credentials and test payment webhooks, email, custom domains and official WhatsApp Cloud API.
- Complete staging tenant-isolation, security, load and disaster-recovery tests, including a real backup restore and payment/email provider checks.

This deployment skeleton does not make the remaining Manus dependencies disappear and must not be considered production-ready by itself.


## Merchant Paystack accounts

Each merchant connects their own Paystack public and secret keys from the Payments workspace. The secret key is encrypted with AES-256-GCM before it is stored; set a unique `PAYMENT_ENCRYPTION_KEY` of at least 32 characters on the application server and keep it in the server secret store. Back up this key separately from PostgreSQL: losing it makes stored merchant credentials unrecoverable. Never place it in a browser variable or commit it.

Configure the merchant's Paystack webhook to `https://APP_DOMAIN/api/webhooks/paystack`. The webhook is mounted before the JSON body parser so the signature is checked against the exact raw request bytes. Successful events are independently verified against Paystack and matched to the recorded amount, currency and reference before the order is marked paid. The integration uses merchant credentials so settlement goes to the merchant's own Paystack account. Test with Paystack test keys before switching to a matching live key pair.

The repository can initialize Paystack checkout and process signed webhooks, but live payment collection is not production-verified until a merchant test account, webhook delivery, successful charge, failed charge, duplicate delivery and reconciliation have all been exercised in staging.
