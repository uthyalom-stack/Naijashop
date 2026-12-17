import { afterEach, describe, expect, it, vi } from "vitest";
import { validateRuntimeEnvironment } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("runtime environment validation", () => {
  it("allows isolated development and test configurations", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("SESSION_SECRET", "");
    expect(() => validateRuntimeEnvironment()).not.toThrow();
  });

  it("requires a database, dedicated session secret and public app URL in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("SESSION_SECRET", "");
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("APP_DOMAIN", "");
    expect(() => validateRuntimeEnvironment()).toThrow(/DATABASE_URL/);
    vi.stubEnv("DATABASE_URL", "postgres://naijashop:secret@localhost:5432/naijashop");
    expect(() => validateRuntimeEnvironment()).toThrow(/SESSION_SECRET/);
    vi.stubEnv("SESSION_SECRET", "a".repeat(32));
    expect(() => validateRuntimeEnvironment()).toThrow(/APP_URL or APP_DOMAIN/);
  });

  it("requires HTTPS when production cookies use SameSite=None", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "postgres://naijashop:secret@localhost:5432/naijashop");
    vi.stubEnv("SESSION_SECRET", "a".repeat(32));
    vi.stubEnv("APP_URL", "http://naijashop.example");
    vi.stubEnv("SESSION_COOKIE_SAME_SITE", "none");
    expect(() => validateRuntimeEnvironment()).toThrow(/HTTPS APP_URL/);
    vi.stubEnv("APP_URL", "https://naijashop.example");
    expect(() => validateRuntimeEnvironment()).not.toThrow();
  });
});
