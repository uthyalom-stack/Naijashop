ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "mfaEnabled" boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS "mfaSecretEncrypted" text,
  ADD COLUMN IF NOT EXISTS "mfaPendingSecretEncrypted" text,
  ADD COLUMN IF NOT EXISTS "mfaRecoveryCodes" jsonb DEFAULT '[]'::jsonb NOT NULL;
