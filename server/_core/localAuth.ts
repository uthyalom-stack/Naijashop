import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { accountTokens, auditLogs, rateLimitBuckets, users } from "../../drizzle/schema";
import { promisify } from "node:util";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import * as db from "../db";
import { getDb } from "../db";
import { ENV } from "./env";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

const scrypt = promisify(scryptCallback);
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const passwordSchema = z.string().min(12).max(128);
const emailSchema = z.string().trim().email().max(320);
// Auth throttling protects production logins. Browser end-to-end suites drive
// many real sign-ins from one address, so they raise the ceiling explicitly.
const rateLimitNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const RATE_LIMIT_WINDOW_MS = rateLimitNumber(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000);
const RATE_LIMIT_MAX_ATTEMPTS = rateLimitNumber(process.env.AUTH_RATE_LIMIT_MAX_ATTEMPTS, 10);

async function allowAttempt(req: Request): Promise<boolean> {
  const database = await getDb();
  if (!database) return false;
  const now = new Date();
  const resetAt = new Date(now.getTime() + RATE_LIMIT_WINDOW_MS);
  const identity = req.ip || req.socket.remoteAddress || "unknown";
  const key = createHash("sha256").update(`auth:${req.path}:${identity}`).digest("hex");
  try {
    const [bucket] = await database.insert(rateLimitBuckets).values({
      key, count: 1, resetAt, updatedAt: now,
    }).onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= now() THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= now() THEN now() + interval '15 minutes' ELSE ${rateLimitBuckets.resetAt} END`,
        updatedAt: sql`now()`,
      },
    }).returning({ count: rateLimitBuckets.count });
    if (Math.random() < 0.01) {
      await database.delete(rateLimitBuckets).where(lt(rateLimitBuckets.resetAt, new Date(now.getTime() - 24 * 60 * 60 * 1000)));
    }
    return Boolean(bucket && bucket.count <= RATE_LIMIT_MAX_ATTEMPTS);
  } catch (error) {
    console.error("[Auth] Database rate limit check failed:", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}

async function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return await scrypt(password, salt, 64) as Buffer;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await derivePassword(password, salt);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, saltHex, hashHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !saltHex || !hashHex || !/^[a-f0-9]{32}$/i.test(saltHex) || !/^[a-f0-9]{128}$/i.test(hashHex)) {
    return false;
  }
  const expected = Buffer.from(hashHex, "hex");
  const actual = await derivePassword(password, Buffer.from(saltHex, "hex"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function sendAccountEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY ?? "";
  const from = process.env.RESEND_FROM_EMAIL ?? "";
  if (!key || !from) return false;
  const response = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  const data = await response.json().catch(() => ({})) as { id?: string };
  return response.ok && Boolean(data.id);
}

async function issueAccountToken(userId: number, type: "email_verification" | "password_reset" | "email_change", email: string, returnTo?: string): Promise<boolean> {
  const database = await getDb();
  if (!database) return false;
  const appUrl = (process.env.APP_URL ?? (process.env.APP_DOMAIN ? `https://${process.env.APP_DOMAIN}` : "")).replace(/\/+$/, "");
  if (!appUrl) return false;
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + (type === "email_verification" ? 24 : 1) * 60 * 60 * 1000);
  await database.delete(accountTokens).where(and(eq(accountTokens.userId, userId), eq(accountTokens.type, type), sql`${accountTokens.usedAt} IS NULL`));
  await database.delete(accountTokens).where(lt(accountTokens.expiresAt, new Date()));
  await database.insert(accountTokens).values({ userId, type, tokenHash, email: type === "email_change" ? email : null, expiresAt });
  const url = type === "email_verification"
    ? `${appUrl}/api/auth/verify-email?token=${rawToken}${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ""}`
    : type === "password_reset" ? `${appUrl}/reset-password?token=${rawToken}` : `${appUrl}/api/auth/confirm-email-change?token=${rawToken}`;
  const subject = type === "email_verification" ? "Verify your NaijaShop email" : type === "password_reset" ? "Reset your NaijaShop password" : "Confirm your new NaijaShop email";
  const message = type === "email_verification"
    ? `Verify your email address to activate your NaijaShop account: ${url}. This link expires in 24 hours.`
    : type === "password_reset" ? `A password reset was requested for your NaijaShop account. Choose a new password here: ${url}. This link expires in 1 hour. If you did not request this, ignore this email.` : `Confirm this email address change for your NaijaShop account: ${url}. This link expires in 1 hour. If you did not request this, ignore this email.`;
  const sent = await sendAccountEmail(email, subject, message).catch(() => false);
  if (!sent) await database.delete(accountTokens).where(eq(accountTokens.tokenHash, tokenHash));
  return sent;
}


function base32Encode(bytes: Buffer): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, value = 0, output = "";
  for (const byte of bytes) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}
function base32Decode(value: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, buffer = 0; const output: number[] = [];
  for (const char of value.toUpperCase().replace(/=+$/g, "")) {
    const index = alphabet.indexOf(char); if (index < 0) throw new Error("Invalid MFA secret.");
    buffer = (buffer << 5) | index; bits += 5;
    if (bits >= 8) { output.push((buffer >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(output);
}
function mfaEncryptionKey(): Buffer {
  const secret = ENV.cookieSecret;
  if (secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters to protect MFA secrets.");
  return createHash("sha256").update(secret).digest();
}
function encryptMfaSecret(secret: string): string {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", mfaEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}
function decryptMfaSecret(value: string): string {
  const [iv, tag, encrypted] = value.split(".");
  if (!iv || !tag || !encrypted) throw new Error("Stored MFA secret is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", mfaEncryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}
export function verifyTotp(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const key = base32Decode(secret), now = Math.floor(Date.now() / 30000);
  for (const step of [now - 1, now, now + 1]) {
    const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(step));
    const digest = createHmac("sha1", key).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const binary = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) | ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
    const expected = String(binary % 1_000_000).padStart(6, "0");
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return true;
  }
  return false;
}
async function authenticatedUser(req: Request) {
  const session = await sdk.authenticateRequest(req);
  return session ? db.getUserByOpenId(session.openId) : null;
}
async function verifyMfaLogin(user: NonNullable<Awaited<ReturnType<typeof db.getUserByEmail>>>, code: string): Promise<boolean> {
  if (user.mfaSecretEncrypted && verifyTotp(decryptMfaSecret(user.mfaSecretEncrypted), code)) return true;
  const database = await getDb(); if (!database) return false;
  const codeHash = createHash("sha256").update(code.toUpperCase()).digest("hex");
  let accepted = false;
  await database.transaction(async tx => {
    const [fresh] = await tx.select({ recovery: users.mfaRecoveryCodes }).from(users).where(eq(users.id, user.id)).limit(1).for("update");
    const codes = fresh?.recovery ?? [];
    if (codes.includes(codeHash)) {
      await tx.update(users).set({ mfaRecoveryCodes: codes.filter(item => item !== codeHash) }).where(eq(users.id, user.id));
      accepted = true;
    }
  });
  return accepted;
}

function publicUser(user: Awaited<ReturnType<typeof db.createLocalUser>>) {
  return {
    id: user.id,
    openId: user.openId,
    name: user.name,
    email: user.email,
    loginMethod: user.loginMethod,
    role: user.role,
  };
}

function setSession(res: Response, req: Request, openId: string, name: string, sessionVersion = 0) {
  return sdk.createSessionToken(openId, { name, sessionVersion, expiresInMs: SESSION_TTL_MS }).then(token => {
    res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(req), maxAge: SESSION_TTL_MS });
  });
}

export function registerLocalAuthRoutes(app: Express) {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    if (!(await allowAttempt(req))) {
      res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const parsed = z.object({
      name: z.string().trim().min(2).max(120),
      email: emailSchema,
      password: passwordSchema,
      inviteToken: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a valid name, email and password of at least 12 characters." });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    try {
      if (await db.getUserByEmail(email)) {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }
      const user = await db.createLocalUser({
        openId: `local_${randomUUID().replace(/-/g, "")}`,
        name: parsed.data.name,
        email,
        passwordHash: await hashPassword(parsed.data.password),
        role: ENV.superAdminEmail && email === ENV.superAdminEmail ? "admin" : "user",
      });
      const verificationSent = await issueAccountToken(user.id, "email_verification", email, parsed.data.inviteToken ? `/merchant?invite=${parsed.data.inviteToken}` : undefined);
      if (!verificationSent) {
        res.status(503).json({ error: "Your account was created, but verification email could not be sent. Ask for a new verification email after email delivery is configured." });
        return;
      }
      res.status(201).json({ verificationRequired: true });
    } catch (error) {
      if ((error as { code?: string })?.code === "23505") {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }
      console.error("[Auth] Registration failed:", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Account creation failed. Please try again." });
    }
  });


  app.post("/api/auth/resend-verification", async (req: Request, res: Response) => {
    if (!(await allowAttempt(req))) { res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." }); return; }
    const parsed = z.object({ email: emailSchema }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Enter a valid email address." }); return; }
    try {
      const user = await db.getUserByEmail(parsed.data.email.toLowerCase());
      if (user && !user.emailVerifiedAt) await issueAccountToken(user.id, "email_verification", user.email ?? parsed.data.email);
    } catch { /* Keep account existence private. */ }
    res.json({ message: "If this account needs verification, a new email will be sent when delivery is available." });
  });

  app.post("/api/auth/account-recovery/request", async (req: Request, res: Response) => {
    if (!(await allowAttempt(req))) { res.status(429).json({ error: "Too many attempts. Try again later." }); return; }
    const parsed = z.object({
      email: emailSchema,
      message: z.string().trim().min(10).max(1000),
    }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Enter a valid email and a message of at least 10 characters." }); return; }
    try {
      const user = await db.getUserByEmail(parsed.data.email.toLowerCase());
      if (user?.accountStatus === "suspended") {
        const database = await getDb();
        if (database) {
          await database.insert(auditLogs).values({
            actorUserId: user.id,
            action: "account.recovery_requested",
            entityType: "user",
            entityId: String(user.id),
            metadata: { message: parsed.data.message.slice(0, 1000), email: user.email },
          });
        }
        const apiKey = process.env.RESEND_API_KEY ?? "";
        const from = process.env.RESEND_FROM_EMAIL ?? "";
        const recipient = process.env.PLATFORM_OWNER_EMAIL ?? "";
        if (apiKey && from && recipient) {
          await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
            method: "POST",
            headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
            body: JSON.stringify({
              from, to: [recipient], subject: "NaijaShop account recovery request",
              text: `Recovery request for ${user.email}.\n\n${parsed.data.message}`,
            }),
          }).catch(() => undefined);
        }
      }
    } catch { /* Keep account existence and status private. */ }
    res.json({ message: "If this account is suspended, the recovery request has been recorded for review." });
  });

  app.post("/api/auth/password-reset/request", async (req: Request, res: Response) => {
    if (!(await allowAttempt(req))) { res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." }); return; }
    const parsed = z.object({ email: emailSchema }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Enter a valid email address." }); return; }
    try {
      const user = await db.getUserByEmail(parsed.data.email.toLowerCase());
      if (user?.passwordHash && user.email) await issueAccountToken(user.id, "password_reset", user.email);
    } catch { /* Keep account existence private. */ }
    res.json({ message: "If an account exists for that email, password reset instructions will be sent." });
  });

  app.post("/api/auth/password-reset/confirm", async (req: Request, res: Response) => {
    const parsed = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/i), password: passwordSchema }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Use a valid reset link and a password of at least 12 characters." }); return; }
    const database = await getDb();
    if (!database) { res.status(503).json({ error: "Account service is unavailable." }); return; }
    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    try {
      await database.transaction(async tx => {
        const [token] = await tx.select().from(accountTokens).where(and(
          eq(accountTokens.tokenHash, tokenHash), eq(accountTokens.type, "password_reset"),
          sql`${accountTokens.usedAt} IS NULL`, gt(accountTokens.expiresAt, new Date()),
        )).limit(1).for("update");
        if (!token) throw new Error("This reset link is invalid or expired.");
        await tx.update(users).set({
          passwordHash: await hashPassword(parsed.data.password),
          emailVerifiedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date(),
        }).where(eq(users.id, token.userId));
        await tx.update(accountTokens).set({ usedAt: new Date() }).where(and(
          eq(accountTokens.userId, token.userId), eq(accountTokens.type, "password_reset"),
          sql`${accountTokens.usedAt} IS NULL`,
        ));
      });
      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Password reset failed." });
    }
  });

  app.get("/api/auth/verify-email", async (req: Request, res: Response) => {
    const rawToken = typeof req.query.token === "string" ? req.query.token : "";
    if (!/^[a-f0-9]{64}$/i.test(rawToken)) { res.redirect("/login?verification=invalid"); return; }
    const database = await getDb();
    if (!database) { res.redirect("/login?verification=unavailable"); return; }
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    try {
      await database.transaction(async tx => {
        const [token] = await tx.select().from(accountTokens).where(and(
          eq(accountTokens.tokenHash, tokenHash), eq(accountTokens.type, "email_verification"),
          sql`${accountTokens.usedAt} IS NULL`, gt(accountTokens.expiresAt, new Date()),
        )).limit(1).for("update");
        if (!token) throw new Error("This verification link is invalid or expired.");
        await tx.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, token.userId));
        await tx.update(accountTokens).set({ usedAt: new Date() }).where(eq(accountTokens.id, token.id));
      });
      const requestedReturn = typeof req.query.returnTo === "string" ? req.query.returnTo : "";
      const inviteReturn = requestedReturn.match(/^\/merchant\?invite=([a-f0-9]{64})$/i);
      const safeReturn = inviteReturn ? `/login?invite=${inviteReturn[1]}` : "/login?verification=success";
      res.redirect(safeReturn);
    } catch { res.redirect("/login?verification=invalid"); }
  });


  app.post("/api/auth/mfa/setup", async (req: Request, res: Response) => {
    const user = await authenticatedUser(req);
    if (!user) { res.status(401).json({ error: "Sign in to configure multi-factor authentication." }); return; }
    if (!user.passwordHash) { res.status(400).json({ error: "Set a password before enabling multi-factor authentication." }); return; }
    if (user.mfaEnabled) { res.status(409).json({ error: "Multi-factor authentication is already enabled." }); return; }
    const parsed = z.object({ password: z.string().min(1).max(128) }).safeParse(req.body);
    if (!parsed.success || !(await verifyPassword(parsed.data.password, user.passwordHash))) { res.status(400).json({ error: "Enter your current password to begin MFA setup." }); return; }
    try {
      const secret = base32Encode(randomBytes(20));
      const database = await getDb(); if (!database) { res.status(503).json({ error: "Account service is unavailable." }); return; }
      await database.update(users).set({ mfaPendingSecretEncrypted: encryptMfaSecret(secret) }).where(eq(users.id, user.id));
      const label = encodeURIComponent(user.email ?? user.openId), issuer = encodeURIComponent("NaijaShop");
      res.json({ secret, otpauthUrl: `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30` });
    } catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : "MFA setup failed." }); }
  });

  app.post("/api/auth/mfa/enable", async (req: Request, res: Response) => {
    const user = await authenticatedUser(req);
    if (!user) { res.status(401).json({ error: "Sign in to enable multi-factor authentication." }); return; }
    const parsed = z.object({ code: z.string().regex(/^\d{6}$/) }).safeParse(req.body);
    if (!parsed.success || !user.mfaPendingSecretEncrypted) { res.status(400).json({ error: "Start MFA setup and enter the six-digit code from your authenticator." }); return; }
    try {
      const secret = decryptMfaSecret(user.mfaPendingSecretEncrypted);
      if (!verifyTotp(secret, parsed.data.code)) { res.status(400).json({ error: "That authenticator code is not valid. Try the current code." }); return; }
      const recoveryCodes = Array.from({ length: 8 }, () => randomBytes(5).toString("hex").toUpperCase());
      const hashes = recoveryCodes.map(code => createHash("sha256").update(code).digest("hex"));
      const database = await getDb(); if (!database) { res.status(503).json({ error: "Account service is unavailable." }); return; }
      await database.update(users).set({ mfaEnabled: true, mfaSecretEncrypted: user.mfaPendingSecretEncrypted, mfaPendingSecretEncrypted: null, mfaRecoveryCodes: hashes }).where(eq(users.id, user.id));
      res.json({ enabled: true, recoveryCodes });
    } catch { res.status(400).json({ error: "MFA could not be enabled. Restart setup and try again." }); }
  });

  app.post("/api/auth/mfa/disable", async (req: Request, res: Response) => {
    const user = await authenticatedUser(req);
    if (!user) { res.status(401).json({ error: "Sign in to disable multi-factor authentication." }); return; }
    const parsed = z.object({ password: z.string().min(1).max(128), code: z.string().min(6).max(32) }).safeParse(req.body);
    if (!parsed.success || !user.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) { res.status(400).json({ error: "Enter your current password and a valid authenticator or recovery code." }); return; }
    if (!user.mfaEnabled || !(await verifyMfaLogin(user, parsed.data.code))) { res.status(400).json({ error: "The authenticator or recovery code is invalid." }); return; }
    const database = await getDb(); if (!database) { res.status(503).json({ error: "Account service is unavailable." }); return; }
    await database.update(users).set({ mfaEnabled: false, mfaSecretEncrypted: null, mfaPendingSecretEncrypted: null, mfaRecoveryCodes: [], sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, user.id));
    res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(req) });
    res.json({ success: true });
  });

  app.post("/api/auth/email-change/request", async (req: Request, res: Response) => {
    const user = await authenticatedUser(req);
    if (!user) { res.status(401).json({ error: "Sign in to change your email address." }); return; }
    const parsed = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).safeParse(req.body);
    if (!parsed.success || !user.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) { res.status(400).json({ error: "Enter a valid email and your current password." }); return; }
    const nextEmail = parsed.data.email.toLowerCase();
    if (nextEmail === user.email?.toLowerCase()) { res.status(400).json({ error: "That is already your account email." }); return; }
    try {
      const existing = await db.getUserByEmail(nextEmail);
      if (existing && existing.id !== user.id) { res.status(409).json({ error: "That email address is already in use." }); return; }
      const sent = await issueAccountToken(user.id, "email_change", nextEmail);
      if (!sent) { res.status(503).json({ error: "Email confirmation could not be sent. Check email delivery configuration." }); return; }
      res.json({ success: true, message: "A confirmation link has been sent to your new email address." });
    } catch { res.status(503).json({ error: "The email change could not be requested." }); }
  });

  app.get("/api/auth/confirm-email-change", async (req: Request, res: Response) => {
    const rawToken = typeof req.query.token === "string" ? req.query.token : "";
    if (!/^[a-f0-9]{64}$/i.test(rawToken)) { res.redirect("/login?email-change=invalid"); return; }
    const database = await getDb(); if (!database) { res.redirect("/login?email-change=unavailable"); return; }
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    try {
      await database.transaction(async tx => {
        const [token] = await tx.select().from(accountTokens).where(and(eq(accountTokens.tokenHash, tokenHash), eq(accountTokens.type, "email_change"), sql`${accountTokens.usedAt} IS NULL`, gt(accountTokens.expiresAt, new Date()))).limit(1).for("update");
        if (!token?.email) throw new Error("invalid");
        await tx.update(users).set({ email: token.email, emailVerifiedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1`, updatedAt: new Date() }).where(eq(users.id, token.userId));
        await tx.update(accountTokens).set({ usedAt: new Date() }).where(and(eq(accountTokens.userId, token.userId), eq(accountTokens.type, "email_change"), sql`${accountTokens.usedAt} IS NULL`));
      });
      res.redirect("/login?email-change=success");
    } catch { res.redirect("/login?email-change=invalid"); }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    if (!(await allowAttempt(req))) {
      res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const parsed = z.object({
      email: emailSchema,
      password: z.string().min(1).max(128),
      mfaCode: z.string().trim().max(32).optional(),
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a valid email and password." });
      return;
    }

    try {
      const user = await db.getUserByEmail(parsed.data.email.toLowerCase());
      if (!user?.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
        res.status(401).json({ error: "Email or password is incorrect." });
        return;
      }
      if (user.accountStatus === "suspended") {
        res.status(403).json({ error: "This account is suspended. Submit an account recovery request to contact NaijaShop support." });
        return;
      }
      if (!user.emailVerifiedAt) {
        res.status(403).json({ error: "Verify your email address before signing in. Check your inbox for the verification link." });
        return;
      }
      if (user.mfaEnabled) {
        if (!parsed.data.mfaCode) { res.status(202).json({ mfaRequired: true }); return; }
        if (!(await verifyMfaLogin(user, parsed.data.mfaCode))) { res.status(401).json({ error: "The authentication code is invalid or has already been used." }); return; }
      }
      const promoteToAdmin = Boolean(ENV.superAdminEmail && user.email?.toLowerCase() === ENV.superAdminEmail && user.role !== "admin");
      await db.upsertUser({
        openId: user.openId,
        lastSignedIn: new Date(),
        ...(promoteToAdmin ? { role: "admin" as const } : {}),
      });
      await setSession(res, req, user.openId, user.name ?? "", user.sessionVersion);
      res.json({ user: publicUser(user as Awaited<ReturnType<typeof db.createLocalUser>>) });
    } catch (error) {
      console.error("[Auth] Login failed:", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Login failed. Please try again." });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(req) });
    res.status(200).json({ success: true });
  });
}
