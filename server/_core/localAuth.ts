import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import * as db from "../db";
import { ENV } from "./env";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

const scrypt = promisify(scryptCallback);
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const passwordSchema = z.string().min(12).max(128);
const emailSchema = z.string().trim().email().max(320);
const attempts = new Map<string, { count: number; resetAt: number }>();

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

function setSession(res: Response, req: Request, openId: string, name: string) {
  return sdk.createSessionToken(openId, { name, expiresInMs: SESSION_TTL_MS }).then(token => {
    res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(req), maxAge: SESSION_TTL_MS });
  });
}

export function registerLocalAuthRoutes(app: Express) {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    if (!allowAttempt(req)) {
      res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const parsed = z.object({
      name: z.string().trim().min(2).max(120),
      email: emailSchema,
      password: passwordSchema,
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
      await setSession(res, req, user.openId, user.name ?? "");
      res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if ((error as { code?: string })?.code === "23505") {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }
      console.error("[Auth] Registration failed:", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Account creation failed. Please try again." });
    }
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
      const promoteToAdmin = Boolean(ENV.superAdminEmail && user.email?.toLowerCase() === ENV.superAdminEmail && user.role !== "admin");
      await db.upsertUser({
        openId: user.openId,
        lastSignedIn: new Date(),
        ...(promoteToAdmin ? { role: "admin" as const } : {}),
      });
      await setSession(res, req, user.openId, user.name ?? "");
      res.json({ user: publicUser(user as Awaited<ReturnType<typeof db.createLocalUser>>) });
    } catch (error) {
      console.error("[Auth] Login failed:", error instanceof Error ? error.message : "unknown error");
      res.status(500).json({ error: "Login failed. Please try again." });
    }
  });

  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    res.clearCookie(COOKIE_NAME, { path: "/", httpOnly: true, secure: true, sameSite: "none" });
    res.status(200).json({ success: true });
  });
}
