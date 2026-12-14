import type { Express } from "express";
import { storageGet } from "../storage";

function isSafePublicKey(rawKey: string): boolean {
  if (!rawKey || rawKey.includes("\\") || rawKey.includes("\0")) return false;
  let decoded = rawKey;
  try {
    for (let i = 0; i < 3; i++) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return false;
  }
  const segments = decoded.replace(/^\/+/, "").split("/");
  return segments[0] === "public" && segments.length > 1 &&
    segments.every(segment => segment && segment !== "." && segment !== "..");
}

/** Backward-compatible URL for old public media keys, now resolved through R2. */
export function registerStorageProxy(app: Express) {
  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key || !isSafePublicKey(key)) {
      res.set("Cache-Control", "no-store");
      res.status(404).send("Not Found");
      return;
    }
    try {
      const asset = await storageGet(key);
      res.set("Cache-Control", "public, max-age=300");
      res.redirect(302, asset.url);
    } catch (error) {
      console.warn("[StorageProxy] R2 asset resolution failed:", error instanceof Error ? error.message : "unknown error");
      res.set("Cache-Control", "no-store");
      res.status(404).send("Not Found");
    }
  });
}
