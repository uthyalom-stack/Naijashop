import type { Express, Request } from "express";
import { and, eq } from "drizzle-orm";
import { businesses, storefrontDomains, storefrontSettings } from "../drizzle/schema";
import { getDb } from "./db";
import type { StorefrontPageRecord } from "../shared/storefrontContent";

function originFor(req: Request) {
  return (process.env.APP_URL ?? `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
}

function xmlEscape(value: string) {
  return value.replace(/[<>&'"]/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character] ?? character);
}

async function storefrontForRequest(req: Request) {
  const db = await getDb();
  if (!db) return null;
  const host = (req.get("host") ?? "").split(":")[0].toLowerCase();
  if (host && !host.endsWith("localhost") && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const [domain] = await db.select({ businessId: storefrontDomains.businessId })
      .from(storefrontDomains)
      .where(and(eq(storefrontDomains.status, "verified"), eq(storefrontDomains.customDomain, host)))
      .limit(1);
    if (domain) return domain.businessId;
  }
  const parts = (req.originalUrl ?? req.path ?? "").split("?")[0].split("/").filter(Boolean);
  const slug = String(req.params.slug ?? (parts[0] === "store" ? parts[1] : "") ?? "").trim().toLowerCase();
  if (!slug) return null;
  const [business] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.slug, slug), eq(businesses.status, "active"))).limit(1);
  return business?.id ?? null;
}

async function publishedSite(businessId: number) {
  const db = await getDb();
  if (!db) return null;
  const [settings] = await db.select({
    isPublished: storefrontSettings.isPublished,
    publishedConfig: storefrontSettings.publishedConfig,
    publishedPages: storefrontSettings.publishedPages,
  }).from(storefrontSettings).where(eq(storefrontSettings.businessId, businessId)).limit(1);
  if (!settings?.isPublished) return null;
  const pages = (settings.publishedPages ?? []) as StorefrontPageRecord[];
  return { config: settings.publishedConfig, pages };
}

function pageUrl(origin: string, basePath: string, page: StorefrontPageRecord) {
  if (page.isHome) return `${origin}${basePath}`;
  return `${origin}${basePath}/${page.slug}`;
}

export function registerStorefrontSeoRoutes(app: Express) {
  app.get(["/store/:slug/sitemap.xml", "/sitemap.xml"], async (req, res) => {
    try {
      const businessId = await storefrontForRequest(req);
      const site = businessId ? await publishedSite(businessId) : null;
      if (!businessId || !site) return res.status(404).type("text/plain").send("Sitemap not found.");
      if (site.config?.seo?.sitemapEnabled === false) return res.status(404).type("text/plain").send("Sitemap disabled.");
      const origin = originFor(req);
      const basePath = req.params.slug ? `/store/${req.params.slug}` : "";
      const visible = site.pages.filter(page => page.visible);
      const entries = (visible.length ? visible : []).map(page => {
        const url = pageUrl(origin, basePath, page);
        return `<url><loc>${xmlEscape(url)}</loc><changefreq>weekly</changefreq><priority>${page.isHome ? "1.0" : "0.7"}</priority></url>`;
      }).join("");
      res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`);
    } catch (error) {
      console.error("[Storefront SEO] Sitemap failed:", error);
      res.status(500).type("text/plain").send("Sitemap unavailable.");
    }
  });

  app.get(["/store/:slug/robots.txt", "/robots.txt"], async (req, res) => {
    try {
      const businessId = await storefrontForRequest(req);
      const site = businessId ? await publishedSite(businessId) : null;
      if (!businessId || !site) return res.status(404).type("text/plain").send("Robots file not found.");
      const origin = originFor(req);
      const basePath = req.params.slug ? `/store/${req.params.slug}` : "";
      const noindex = String(site.config?.seo?.robots ?? "").includes("noindex");
      const lines = noindex
        ? ["User-agent: *", "Disallow: /"]
        : ["User-agent: *", "Allow: /", `Sitemap: ${origin}${basePath}/sitemap.xml`];
      res.type("text/plain").send(`${lines.join("\n")}\n`);
    } catch (error) {
      console.error("[Storefront SEO] Robots failed:", error);
      res.status(500).type("text/plain").send("Robots file unavailable.");
    }
  });
}

export type StorefrontMeta = {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  image: string | null;
  favicon: string | null;
  structuredData: boolean;
  siteName: string;
};

export async function storefrontMetaForRequest(req: Request): Promise<StorefrontMeta | null> {
  const businessId = await storefrontForRequest(req);
  if (!businessId) return null;
  const site = await publishedSite(businessId);
  if (!site) return null;
  const parts = (req.originalUrl ?? req.path ?? "").split("?")[0].split("/").filter(Boolean);
  const slug = String(req.params.slug ?? (parts[0] === "store" ? parts[1] : "") ?? "").trim().toLowerCase();
  const pageSlug = String(req.params.page ?? (parts[0] === "store" ? parts[2] : "") ?? "").trim().toLowerCase();
  const page = pageSlug ? site.pages.find(item => item.slug === pageSlug && item.visible) : site.pages.find(item => item.isHome);
  if (pageSlug && !page) return null;
  const seo = site.config?.seo;
  const origin = originFor(req);
  const basePath = slug ? `/store/${slug}` : "";
  const canonical = seo?.canonical?.trim() || `${origin}${basePath}${page && !page.isHome ? `/${page.slug}` : ""}`;
  return {
    title: page?.seoTitle || seo?.title || site.config?.header?.logoText || "NaijaShop storefront",
    description: page?.seoDescription || seo?.description || site.config?.description || "",
    canonical,
    robots: seo?.robots || "index,follow",
    image: seo?.ogImage ?? site.config?.heroImageUrl ?? null,
    favicon: seo?.favicon ?? null,
    structuredData: seo?.structuredData !== false,
    siteName: site.config?.header?.logoText || site.config?.seo?.title || "NaijaShop storefront",
  };
}

function escapeHtml(value: string) {
  return value.replace(/[<>&"]/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[character] ?? character);
}

export function injectStorefrontMeta(html: string, meta: StorefrontMeta) {
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    meta.image ? `<meta property="og:image" content="${escapeHtml(meta.image)}" />` : "",
    meta.favicon ? `<link rel="icon" href="${escapeHtml(meta.favicon)}" />` : "",
    meta.structuredData ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: meta.siteName, url: meta.canonical })}</script>` : "",
  ].filter(Boolean).join("\n    ");
  return html
    .replace(/<meta\s+name="description"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<title>[\s\S]*?<\/title>/i, tags);
}
