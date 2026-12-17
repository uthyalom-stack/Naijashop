// Platform values are read at use time. See the Webdev service/authentication skills.
export const ENV = {
  get appId() { return process.env.NAIJASHOP_APP_ID ?? process.env.MANUS_PROJECT_ID ?? "naijashop"; },
  get cookieSecret() { return process.env.SESSION_SECRET ?? process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  // Preserve the legacy hint when supplied; otherwise roles remain application data.
  get ownerOpenId() { return process.env.OWNER_OPEN_ID ?? ""; },
  get superAdminEmail() { return (process.env.SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase(); },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get aiApiBaseUrl() { return (process.env.AI_API_BASE_URL ?? "").replace(/\/+$/, ""); },
  get aiApiKey() { return process.env.AI_API_KEY ?? ""; },
  get aiModel() { return process.env.AI_MODEL ?? "gpt-4.1-mini"; },
  get aiImageModel() { return process.env.AI_IMAGE_MODEL ?? "gpt-image-1"; },
  get aiImageSize() { return process.env.AI_IMAGE_SIZE ?? "1024x1024"; },
  get aiTranscriptionModel() { return process.env.AI_TRANSCRIPTION_MODEL ?? "whisper-1"; },
  get googleMapsApiKey() { return process.env.GOOGLE_MAPS_API_KEY ?? ""; },
  get r2PublicBaseUrl() { return (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/+$/, ""); },
  // Deprecated adapters retained only for optional legacy platform utilities.
  get forgeApiUrl() { return process.env.LEGACY_MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.LEGACY_MANUS_API_KEY ?? ""; },
};

/** Fail fast on unsafe or incomplete runtime configuration before accepting traffic. */
export function validateRuntimeEnvironment(): void {
  const mode = process.env.NODE_ENV ?? "development";
  if (!["development", "test", "production"].includes(mode)) {
    throw new Error("NODE_ENV must be development, test, or production.");
  }
  if (mode !== "production") return;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in production.");
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters in production.");
  }
  if (!process.env.APP_URL && !process.env.APP_DOMAIN) {
    throw new Error("APP_URL or APP_DOMAIN is required in production.");
  }
  const sameSite = process.env.SESSION_COOKIE_SAME_SITE ?? "lax";
  if (!["lax", "strict", "none"].includes(sameSite)) {
    throw new Error("SESSION_COOKIE_SAME_SITE must be lax, strict, or none.");
  }
  if (sameSite === "none" && !(process.env.APP_URL ?? "").startsWith("https://")) {
    throw new Error("SameSite=None requires an HTTPS APP_URL.");
  }
}
