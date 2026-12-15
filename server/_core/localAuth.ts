import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { accountTokens, rateLimitBuckets, users } from "../../drizzle/schema";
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
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 10;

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
        count: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= ${now} THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= ${now} THEN ${resetAt} ELSE ${rateLimitBuckets.resetAt} END`,
        updatedAt: now,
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

function allowAttempt(req: Request): boolean {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (current.count >= 10) return false;
  current.count += 1;
  return true;
}


async function sendAccountEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY ?? "";
  const from = process.env.RESEND_FROM_EMAIL ?? "";
  if (!key || !from) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  const data = await response.json().catch(() => ({})) as { id?: string };
  return response.ok && Boolean(data.id);
}

async function issueAccountToken(userId: number, type: "email_verification" | "password_reset", email: string, returnTo?: string): Promise<boolean> {
  const database = await getDb();
  if (!database) return false;
  const appUrl = (process.env.APP_URL ?? (process.env.APP_DOMAIN ? `https://${process.env.APP_DOMAIN}` : "")).replace(/\/+$/, "");
  if (!appUrl) return false;
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + (type === "email_verification" ? 24 : 1) * 60 * 60 * 1000);
  await database.delete(accountTokens).where(and(eq(accountTokens.userId, userId), eq(accountTokens.type, type), sql`${accountTokens.usedAt} IS NULL`));
  await database.delete(accountTokens).where(lt(accountTokens.expiresAt, new Date()));
  await database.insert(accountTokens).values({ userId, type, tokenHash, expiresAt });
  const url = type === "email_verification"
    ? `${appUrl}/api/auth/verify-email?token=${rawToken}${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ""}`
    : `${appUrl}/reset-password?token=${rawToken}`;
  const subject = type === "email_verification" ? "Verify your NaijaShop email" : "Reset your NaijaShop password";
  const message = type === "email_verification"
    ? `Verify your email address to activate your NaijaShop account: ${url}. This link expires in 24 hours.`
    : `A password reset was requested for your NaijaShop account. Choose a new password here: ${url}. This link expires in 1 hour. If you did not request this, ignore this email.`;
  const sent = await sendAccountEmail(email, subject, message).catch(() => false);
  if (!sent) await database.delete(accountTokens).where(eq(accountTokens.tokenHash, tokenHash));
  return sent;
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
    if (!allowAttempt(req)) { res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." }); return; }
    const parsed = z.object({ email: emailSchema }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Enter a valid email address." }); return; }
    try {
      const user = await db.getUserByEmail(parsed.data.email.toLowerCase());
      if (user && !user.emailVerifiedAt) await issueAccountToken(user.id, "email_verification", user.email ?? parsed.data.email);
    } catch { /* Keep account existence private. */ }
    res.json({ message: "If this account needs verification, a new email will be sent when delivery is available." });
  });

  app.post("/api/auth/password-reset/request", async (req: Request, res: Response) => {
    if (!allowAttempt(req)) { res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." }); return; }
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
      const safeReturn = /^\/merchant\?invite=[a-f0-9]{64}$/i.test(requestedReturn) ? requestedReturn : "/login?verification=success";
      res.redirect(safeReturn);
    } catch { res.redirect("/login?verification=invalid"); }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    if (!allowAttempt(req)) {
      res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const parsed = z.object({
      email: emailSchema,
      password: z.string().min(1).max(128),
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
      if (!user.emailVerifiedAt) {
        res.status(403).json({ error: "Verify your email address before signing in. Check your inbox for the verification link." });
        return;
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
