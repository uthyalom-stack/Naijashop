import { z } from "zod";
import {
  domainSchema, footerSchema, headerSchema, seoSchema, storefrontPageInputSchema, themeSchema,
} from "../shared/storefrontContent";

const imageRef = z.string().trim().max(2048).refine(value => /^(https?:\/\/|\/)/.test(value), "Use an https URL or a site-relative image path.");

export const storefrontConfigSchema = z.object({
  templateId: z.string().trim().max(160).regex(/^[a-z0-9-]+$/).nullable().optional(),
  templateVersion: z.number().int().positive().nullable().optional(),
  templateSnapshot: z.record(z.string(), z.unknown()).nullable().optional(),
  pages: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  sections: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  hiddenSections: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  sectionStyles: z.record(z.string(), z.string().trim().max(80)).optional(),
  designRecipe: z.string().trim().max(80).nullable().optional(),
  fontFamily: z.enum(["serif", "sans", "display"]).default("sans"),
  heroLayout: z.enum(["split", "center", "image"]).default("split"),
  showAnnouncement: z.boolean().default(true),
  showProducts: z.boolean().default(true),
  showAbout: z.boolean().default(true),
  showContact: z.boolean().default(true),
  ctaLabel: z.string().trim().min(2).max(48).default("Explore products"),
  footerNote: z.string().trim().max(240).default("Orders are managed directly by this business."),
  description: z.string().trim().max(1200),
  heroTitle: z.string().trim().min(2).max(160),
  heroSubtitle: z.string().trim().max(1200),
  announcement: z.string().trim().max(180),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  heroImageUrl: imageRef.nullable(),
  logoUrl: imageRef.nullable(),
  faviconUrl: imageRef.nullable().optional(),
  brandDescription: z.string().trim().max(400).optional(),
  contactEmail: z.string().trim().email().max(320).nullable().optional(),
  contactPhone: z.string().trim().max(32).nullable().optional(),
  socialLinks: z.array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().url().max(2048) })).max(8).optional(),
  sectionImages: z.record(z.string().trim().max(40), imageRef).optional(),
  galleryImages: z.array(imageRef).max(24).optional(),
  imageFocalPoint: z.string().trim().max(40).optional(),
  navigationLinks: z.array(z.object({ label: z.string().trim().min(1).max(40), href: z.string().trim().min(1).max(240) })).max(12).optional(),
  pagesContent: z.array(z.object({ name: z.string().trim().min(1).max(60), description: z.string().trim().max(600), visible: z.boolean() })).max(20).optional(),
  sectionLayouts: z.record(z.string().trim().max(60), z.string().trim().max(40)).optional(),
  aboutTitle: z.string().trim().max(180),
  aboutBody: z.string().trim().max(3000),
  theme: themeSchema.optional(),
  header: headerSchema.optional(),
  footer: footerSchema.optional(),
  seo: seoSchema.optional(),
  domain: domainSchema.optional(),
});

export const storefrontPagesInputSchema = z.array(storefrontPageInputSchema).min(1).max(20).superRefine((pages, ctx) => {
  const slugs = pages.map(page => page.slug);
  if (new Set(slugs).size !== slugs.length) {
    ctx.addIssue({ code: "custom", message: "Each page needs a unique URL slug.", path: ["pages"] });
  }
  const homes = pages.filter(page => page.kind === "home");
  if (homes.length !== 1) {
    ctx.addIssue({ code: "custom", message: "A website needs exactly one home page.", path: ["pages"] });
  }
});
