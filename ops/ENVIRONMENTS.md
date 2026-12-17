# Environment separation

NaijaShop uses three separate runtime configurations. Keep each environment's database, credentials, storage buckets and provider accounts isolated.

| Environment | Template | Database | Secrets |
|---|---|---|---|
| Development | `.env.development.example` | Local PostgreSQL database ending in `_dev` | Local-only credentials |
| Test / CI | `.env.test.example` | Disposable PostgreSQL database ending in `_test` | Test-only credentials; no live provider keys |
| Production | `.env.example` | Production PostgreSQL service configured by Docker Compose | Unique server-side secrets and production provider credentials |

## Rules

1. Never commit a populated `.env` file. Copy the relevant example into an untracked local file or secret manager.
2. Never point development or automated tests at production PostgreSQL, R2 buckets, payment accounts, WhatsApp numbers or email sender credentials.
3. Production startup fails fast unless `DATABASE_URL`, a dedicated `SESSION_SECRET` of at least 32 characters, and `APP_URL` or `APP_DOMAIN` are configured.
4. Use a different `SESSION_SECRET`, `PAYMENT_ENCRYPTION_KEY`, database password, R2 access key and provider credentials for every environment.
5. Production cookies must use HTTPS. `SESSION_COOKIE_SAME_SITE=none` is accepted only with an HTTPS `APP_URL`.
6. Apply checked-in Drizzle migrations with `pnpm db:migrate`. Do not run `drizzle-kit push` against shared or production databases.
7. CI applies all migrations to a clean PostgreSQL database and runs the migration command again against that already-migrated database to verify safe no-op upgrades.
8. Before an existing production database is upgraded, take a verified backup and run the exact migration set against a recent isolated restore. Keep the application rollback plan and schema compatibility in step with the release.

## Local setup

- Copy `.env.development.example` to `.env`.
- Create the local PostgreSQL database named in `DATABASE_URL`.
- Run `pnpm install --frozen-lockfile`, `pnpm db:migrate`, `pnpm check`, `pnpm test` and `pnpm build`.
- Configure optional provider credentials only when testing that integration. Keep real payment and messaging credentials out of automated tests.

## Production setup

- Follow [DEPLOYMENT.md](DEPLOYMENT.md) and configure the server's untracked `.env`.
- Docker Compose derives the internal container database URL from `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB`; the host-side `DATABASE_URL` example is for direct local development and is overridden inside the Compose services.
- Verify health checks, database migration completion, email delivery, R2 public/private bucket access and backup restore before opening the service to merchants.
