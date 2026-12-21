import { randomBytes } from "node:crypto";
import { resolveCname, resolveTxt } from "node:dns/promises";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  aiUsage, auditLogs, businesses, industryDirectory, products, siteTemplates, storefrontDomains, storefrontPages,
  storefrontSettings, type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { ENV } from "./_core/env";
import { invokeLLM } from "./_core/llm";
import { protectedProcedure, router } from "./_core/trpc";
import { assertBusinessAccess } from "./platformRouter";
import { getBusinessPlan, getBusinessPlanUsage } from "./subscriptions";
import { hydrateStorefrontConfig } from "./storefrontDefaults";
import { ensureDraftPages, loadDraftPages, loadTemplateForBusiness, sectionContextFor } from "./storefrontPages";
import { storefrontConfigSchema, storefrontPagesInputSchema } from "./storefrontSchema";
import {
  applyDesignToSection, defaultPagesForTemplate, defaultSection, footerSchema, headerSchema, sectionLibraryFor,
  seoSchema, slugifyPage, themeSchema, type SectionDefaultsContext, type StorefrontPageKind,
  type StorefrontPageRecord, type StorefrontSection,
} from "../shared/storefrontContent";
import { storefrontDesignFor, storefrontPagePlan } from "../shared/storefrontDesign";

type PageInput = Omit<StorefrontPageRecord, "id" | "businessId" | "createdAt" | "updatedAt" | "sortOrder" | "isHome">;

function pageKindFromTitle(title: string): string {
  const value = title.toLowerCase();
  if (/service|treatment|package|offering/.test(value)) return "services";
  if (/book|appointment|reserv|schedule|consult/.test(value)) return "booking";
  if (/faq|question/.test(value)) return "faq";
  if (/polic|privacy|terms|refund|shipping|delivery|returns/.test(value)) return "policy";
  if (/work|portfolio|project|case stud|gallery of work/.test(value)) return "work";
  if (/listing|propert|real estate/.test(value)) return "listings";
  if (/menu|food|drink|meal/.test(value)) return "menu";
  if (/gallery|lookbook|photos/.test(value)) return "gallery";
  if (/about|story|who we are/.test(value)) return "about";
  if (/shop|store|catalog|collection/.test(value)) return "shop";
  if (/contact|enquir|find us/.test(value)) return "contact";
  return "custom";
}

const RESERVED_SUBDOMAINS = new Set(["www", "app", "api", "admin", "store", "stores", "mail", "support", "help", "status", "docs", "assets", "cdn", "static"]);

function proposalPagesSchema() {
  return z.array(z.object({
    slug: z.string().trim().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().trim().min(1).max(120),
    navLabel: z.string().trim().min(1).max(40),
    kind: z.enum(["home", "about", "shop", "services", "booking", "contact", "faq", "policy", "work", "listings", "menu", "gallery", "custom"]),
    visible: z.boolean().default(true),
    seoTitle: z.string().trim().max(120).default(""),
    seoDescription: z.string().trim().max(320).default(""),
    sections: z.array(z.object({
      id: z.string().trim().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
      type: z.enum([
        "hero", "richText", "imageText", "gallery", "productGrid", "categoryGrid", "testimonials",
        "reviews", "services", "pricing", "faq", "team", "menu", "properties", "portfolio", "booking",
        "contact", "map", "newsletter", "trust", "delivery", "stats", "cta", "logoStrip",
      ]),
      variant: z.string().trim().min(1).max(40).default("default"),
      visible: z.boolean().default(true),
      background: z.enum(["paper", "soft", "ink", "accent", "image"]).default("paper"),
      backgroundImage: z.string().trim().max(2048).nullable().default(null),
      spacing: z.enum(["compact", "normal", "airy"]).default("normal"),
      content: z.record(z.string(), z.unknown()).default({}),
    })).max(40).default([]),
  })).min(1).max(20);
}

const proposalSchema = z.object({
  summary: z.string().trim().min(2).max(1200),
  pages: proposalPagesSchema(),
  theme: themeSchema.partial().optional(),
  header: headerSchema.partial().optional(),
  seo: seoSchema.partial().optional(),
  provider: z.enum(["ai", "rules"]).default("rules"),
});

type Proposal = z.infer<typeof proposalSchema>;

function sanitizeProposalPages(pages: unknown[]): PageInput[] | null {
  const cleaned = pages.map((page, index) => {
    if (!page || typeof page !== "object") return null;
    const record = page as Record<string, unknown>;
    const sections = Array.isArray(record.sections) ? record.sections : [];
    const seen = new Set<string>();
    const cleanSections = sections.map((section, sectionIndex) => {
      if (!section || typeof section !== "object") return null;
      const item = section as Record<string, unknown>;
      let id = typeof item.id === "string" ? item.id.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 64) : `section-${index}-${sectionIndex}`;
      if (!id || seen.has(id)) id = `section-${index}-${sectionIndex}-${randomBytes(3).toString("hex")}`;
      seen.add(id);
      const type = typeof item.type === "string" ? item.type : "richText";
      return {
        id,
        type,
        variant: typeof item.variant === "string" && item.variant.trim() ? item.variant.trim().slice(0, 40) : "default",
        visible: item.visible !== false,
        background: typeof item.background === "string" ? item.background : "paper",
        backgroundImage: typeof item.backgroundImage === "string" ? item.backgroundImage : null,
        spacing: typeof item.spacing === "string" ? item.spacing : "normal",
        content: item.content && typeof item.content === "object" ? item.content : {},
      };
    }).filter(Boolean);
    return {
      slug: typeof record.slug === "string" ? slugifyPage(record.slug) : `page-${index + 1}`,
      title: typeof record.title === "string" && record.title.trim() ? record.title.trim().slice(0, 120) : "Untitled page",
      navLabel: typeof record.navLabel === "string" && record.navLabel.trim() ? record.navLabel.trim().slice(0, 40) : "Page",
      kind: typeof record.kind === "string" ? record.kind : "custom",
      visible: record.visible !== false,
      seoTitle: typeof record.seoTitle === "string" ? record.seoTitle.slice(0, 120) : "",
      seoDescription: typeof record.seoDescription === "string" ? record.seoDescription.slice(0, 320) : "",
      sections: cleanSections,
    };
  }).filter(Boolean);
  const parsed = storefrontPagesInputSchema.safeParse(cleaned);
  return parsed.success ? parsed.data as PageInput[] : null;
}

function styleHint(prompt: string): { mood: string; palette: { paper: string; ink: string; soft: string; accent: string } } {
  const value = prompt.toLowerCase();
  if (/lux|premium|editorial|quiet|refined|elegant/.test(value)) {
    return { mood: "quiet editorial", palette: { paper: "#FAF7F1", ink: "#211F1B", soft: "#E8DFD2", accent: "#A88A6A" } };
  }
  if (/bold|loud|energy|vibrant|street|campaign/.test(value)) {
    return { mood: "bold campaign", palette: { paper: "#FFF8F2", ink: "#1E1A18", soft: "#F3D9C9", accent: "#E2573C" } };
  }
  if (/calm|soft|wellness|spa|beauty|clean/.test(value)) {
    return { mood: "calm wellness", palette: { paper: "#FBFCF8", ink: "#29372F", soft: "#E3EDE5", accent: "#7A9B80" } };
  }
  if (/professional|trust|corporate|clinic|consult/.test(value)) {
    return { mood: "clear professional", palette: { paper: "#F8FAFC", ink: "#1D2B3A", soft: "#E2E9EF", accent: "#7694AE" } };
  }
  return { mood: "warm modern", palette: { paper: "#FBFAF7", ink: "#292823", soft: "#EFEAE2", accent: "#F05D45" } };
}

function rewriteSectionForPrompt(section: StorefrontSection, prompt: string, businessName: string, industryName: string): StorefrontSection {
  const hint = styleHint(prompt);
  const summary = prompt.trim().slice(0, 180);
  const next: StorefrontSection = { ...section, content: { ...section.content } };
  if (section.type === "hero") {
    next.content = {
      ...next.content,
      eyebrow: `${industryName.toUpperCase()} / ${hint.mood.toUpperCase()}`,
      title: next.content.title || businessName,
      subtitle: `${businessName} — ${summary || `a ${hint.mood} ${industryName.toLowerCase()} experience, presented with clarity and care.`}`,
      ctaLabel: next.content.ctaLabel || "Explore",
    };
  } else if (["richText", "imageText", "cta"].includes(section.type)) {
    next.content = {
      ...next.content,
      eyebrow: next.content.eyebrow || hint.mood.toUpperCase(),
      body: `${summary ? `${summary}. ` : ""}${next.content.body || `A ${hint.mood} expression of ${businessName}.`}`.slice(0, 1200),
    };
  } else if (["testimonials", "reviews"].includes(section.type)) {
    next.content = { ...next.content, body: summary || next.content.body };
  }
  return next;
}

function fallbackProposal(input: {
  scope: "site" | "page" | "section";
  prompt: string;
  context: SectionDefaultsContext;
  pages: StorefrontPageRecord[];
  pageSlug?: string;
  sectionId?: string;
  config: StorefrontConfig;
}): Proposal {
  const hint = styleHint(input.prompt);
  const theme = {
    ...(input.config.theme ?? {}),
    paperColor: hint.palette.paper,
    inkColor: hint.palette.ink,
    softColor: hint.palette.soft,
    accentColor: hint.palette.accent,
  };
  if (input.scope === "site") {
    const defaults = defaultPagesForTemplate({
      supportedPages: input.pages.map(page => page.title),
      context: input.context,
    }).map(page => ({
      ...page,
      sections: page.sections.map(section => rewriteSectionForPrompt(section, input.prompt, input.context.businessName, input.context.industryName)),
    }));
    return {
      summary: `Applied a ${hint.mood} direction across ${defaults.length} pages.`,
      pages: defaults,
      theme,
      provider: "rules",
    };
  }
  const target = input.pages.find(page => page.slug === input.pageSlug) ?? input.pages.find(page => page.isHome) ?? input.pages[0];
  if (!target) {
    const defaults = defaultPagesForTemplate({ supportedPages: ["Home"], context: input.context });
    return { summary: `Created a ${hint.mood} home page.`, pages: defaults, theme, provider: "rules" };
  }
  if (input.scope === "section" && input.sectionId) {
    return {
      summary: `Rewrote the selected section in a ${hint.mood} voice.`,
      pages: [{
        ...target,
        sections: target.sections.map(section => section.id === input.sectionId
          ? rewriteSectionForPrompt(section, input.prompt, input.context.businessName, input.context.industryName)
          : section),
      }],
      theme,
      provider: "rules",
    };
  }
  return {
    summary: `Rewrote ${target.title} in a ${hint.mood} voice.`,
    pages: [{
      ...target,
      sections: target.sections.map(section => rewriteSectionForPrompt(section, input.prompt, input.context.businessName, input.context.industryName)),
    }],
    theme,
    provider: "rules",
  };
}

async function contextFor(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, businessId: number) {
  const loaded = await loadTemplateForBusiness(db, businessId);
  const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  const pages = await ensureDraftPages(db, businessId);
  const [settings] = await db.select().from(storefrontSettings).where(eq(storefrontSettings.businessId, businessId)).limit(1);
  const config = hydrateStorefrontConfig(loaded.config, {
    businessName: loaded.businessName, industryName: loaded.industryName, industryGroup: loaded.industryGroup,
    description: business?.description,
  });
  return {
    loaded, business, pages, config,
    context: sectionContextFor({
      businessName: loaded.businessName, industryName: loaded.industryName, industryGroup: loaded.industryGroup,
      industryModules: loaded.industryModules, snapshot: loaded.snapshot, config,
      phone: business?.phone, email: business?.contactEmail, address: business?.address,
      city: business?.city, state: business?.state,
    }),
    isPublished: settings?.isPublished ?? false,
    publishedAt: settings?.publishedAt ?? null,
  };
}

export const websiteBuilderRouter = router({
  state: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const data = await contextFor(db, input.businessId);
    const [industry] = await db.select().from(industryDirectory)
      .where(eq(industryDirectory.slug, data.business!.industryId)).limit(1);
    const templateId = data.config.templateId;
    const [template] = templateId ? await db.select({
      template: siteTemplates, industryName: industryDirectory.name,
      industryGroup: industryDirectory.groupName, industrySubcategories: industryDirectory.subcategories,
    }).from(siteTemplates).innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(eq(siteTemplates.id, templateId)).limit(1) : [];
    const plan = await getBusinessPlan(db, input.businessId);
    const usage = await getBusinessPlanUsage(db, input.businessId);
    const [domain] = await db.select().from(storefrontDomains).where(eq(storefrontDomains.businessId, input.businessId)).limit(1);
    const catalogue = await db.select({
      id: products.id, name: products.name, category: products.category, price: products.price,
      images: products.images, description: products.description,
    }).from(products).where(and(eq(products.businessId, input.businessId), eq(products.status, "active")))
      .orderBy(asc(products.createdAt)).limit(100);
    return {
      business: data.business,
      products: catalogue,
      industry: industry ? { slug: industry.slug, name: industry.name, group: industry.groupName, modules: industry.modules, subcategories: industry.subcategories } : null,
      config: data.config,
      pages: data.pages,
      template: template ? {
        ...template.template, industryName: template.industryName,
        industryGroup: template.industryGroup, industrySubcategories: template.industrySubcategories,
      } : null,
      isPublished: data.isPublished,
      publishedAt: data.publishedAt,
      plan: { code: plan.code, name: plan.name, customDomain: plan.customDomain, customCss: ["pro", "business"].includes(plan.code), aiMonthlyTokenLimit: plan.aiMonthlyTokenLimit },
      usage,
      domain: domain ?? null,
      sectionLibrary: sectionLibraryFor({
        industryGroup: data.loaded.industryGroup,
        modules: data.loaded.snapshot?.designConfig?.modules ?? data.loaded.industryModules,
      }),
    };
  }),

  generate: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    prompt: z.string().trim().min(3).max(1500),
    scope: z.enum(["site", "page", "section"]).default("page"),
    pageSlug: z.string().trim().max(60).optional(),
    sectionId: z.string().trim().max(64).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const data = await contextFor(db, input.businessId);
    const plan = await getBusinessPlan(db, input.businessId);
    const usage = await getBusinessPlanUsage(db, input.businessId);
    if (usage.aiTokensLast30Days >= plan.aiMonthlyTokenLimit) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `This business has reached its ${plan.name} AI allowance for the last 30 days. Request a plan change or try again when the allowance rolls forward.`,
      });
    }

    let proposal = fallbackProposal({
      scope: input.scope, prompt: input.prompt, context: data.context, pages: data.pages,
      pageSlug: input.pageSlug, sectionId: input.sectionId, config: data.config,
    });
    let provider: "ai" | "rules" = "rules";

    if (ENV.aiApiKey) {
      try {
        const target = input.scope === "site" ? null : data.pages.find(page => page.slug === input.pageSlug) ?? data.pages.find(page => page.isHome) ?? data.pages[0];
        const instruction = [
          "You are the NaijaShop website art director. Return only JSON.",
          "Rewrite the website content in a specific, commercially useful way. Do not invent certifications, awards or prices.",
          `Business: ${data.business!.name}. Industry: ${data.loaded.industryName}. Group: ${data.loaded.industryGroup}.`,
          `Scope: ${input.scope}. ${target ? `Target page: ${target.slug}.` : "Whole site."}`,
          input.sectionId ? `Target section id: ${input.sectionId}.` : "",
          `Merchant request: ${input.prompt}`,
          "JSON shape: { summary: string, pages: Page[], theme?: PartialTheme }.",
          "Page: { slug, title, navLabel, kind, visible, seoTitle, seoDescription, sections }.",
          "Section: { id, type, variant, visible, background, backgroundImage, spacing, content }.",
          `Allowed section types: ${["hero","richText","imageText","gallery","productGrid","categoryGrid","testimonials","reviews","services","pricing","faq","team","menu","properties","portfolio","booking","contact","map","newsletter","trust","delivery","stats","cta","logoStrip"].join(", ")}.`,
          "Use only facts supplied above. Keep the existing section ids when rewriting.",
          `Current pages: ${JSON.stringify(data.pages.map(page => ({ slug: page.slug, title: page.title, kind: page.kind, sections: page.sections.map(section => ({ id: section.id, type: section.type })) })))}`,
        ].filter(Boolean).join("\n");
        const result = await invokeLLM({
          messages: [
            { role: "system", content: "You return strict JSON for a website builder. Never wrap JSON in markdown." },
            { role: "user", content: instruction },
          ],
          responseFormat: { type: "json_object" },
          maxTokens: 2500,
        });
        const raw = result.choices?.[0]?.message?.content;
        const text = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map(part => part.type === "text" ? part.text : "").join("") : "";
        const parsed = JSON.parse(text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim()) as Record<string, unknown>;
        const pages = Array.isArray(parsed.pages) ? sanitizeProposalPages(parsed.pages) : null;
        if (pages) {
          proposal = {
            summary: typeof parsed.summary === "string" ? parsed.summary.slice(0, 1200) : proposal.summary,
            pages,
            theme: themeSchema.partial().safeParse(parsed.theme).success ? themeSchema.partial().parse(parsed.theme) : proposal.theme,
            header: headerSchema.partial().safeParse(parsed.header).success ? headerSchema.partial().parse(parsed.header) : undefined,
            seo: seoSchema.partial().safeParse(parsed.seo).success ? seoSchema.partial().parse(parsed.seo) : undefined,
            provider: "ai",
          };
          provider = "ai";
          const tokens = result.usage?.total_tokens ?? 0;
          await db.insert(aiUsage).values({
            businessId: input.businessId, userId: ctx.user.id, feature: "website_builder",
            model: result.model ?? ENV.aiModel, inputTokens: result.usage?.prompt_tokens ?? 0,
            outputTokens: result.usage?.completion_tokens ?? 0, totalTokens: tokens,
            metadata: { scope: input.scope, pageSlug: input.pageSlug ?? null, sectionId: input.sectionId ?? null },
          });
        }
      } catch (error) {
        console.error("[WebsiteBuilder] AI proposal failed, using deterministic rules:", error instanceof Error ? error.message : error);
      }
    }

    return { ...proposal, provider };
  }),

  applyProposal: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    scope: z.enum(["site", "page", "section"]),
    pageSlug: z.string().trim().max(60).optional(),
    sectionId: z.string().trim().max(64).optional(),
    proposal: proposalSchema,
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const data = await contextFor(db, input.businessId);
    let pages: PageInput[] = data.pages.map(page => ({
      slug: page.slug, title: page.title, navLabel: page.navLabel, kind: page.kind,
      visible: page.visible, seoTitle: page.seoTitle, seoDescription: page.seoDescription, sections: page.sections,
    }));
    if (input.scope === "site") {
      pages = input.proposal.pages;
    } else if (input.scope === "page") {
      const incoming = input.proposal.pages[0];
      if (!incoming) throw new TRPCError({ code: "BAD_REQUEST", message: "The AI proposal did not include a page." });
      const index = pages.findIndex(page => page.slug === (input.pageSlug ?? incoming.slug));
      if (index >= 0) pages[index] = { ...pages[index], ...incoming, slug: pages[index].slug };
      else pages.push(incoming);
    } else {
      const incoming = input.proposal.pages[0];
      const targetSection = incoming?.sections.find(section => section.id === input.sectionId) ?? incoming?.sections[0];
      if (!incoming || !targetSection) throw new TRPCError({ code: "BAD_REQUEST", message: "The AI proposal did not include a section." });
      const pageIndex = pages.findIndex(page => page.slug === input.pageSlug);
      if (pageIndex < 0) throw new TRPCError({ code: "NOT_FOUND", message: "The page being edited no longer exists." });
      const sectionIndex = pages[pageIndex].sections.findIndex(section => section.id === input.sectionId);
      if (sectionIndex >= 0) pages[pageIndex] = { ...pages[pageIndex], sections: pages[pageIndex].sections.map(section => section.id === input.sectionId ? { ...targetSection, id: section.id } : section) };
      else pages[pageIndex] = { ...pages[pageIndex], sections: [...pages[pageIndex].sections, targetSection] };
    }
    const homeCount = pages.filter(page => page.kind === "home").length;
    if (homeCount !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The proposal must leave exactly one home page." });
    const config: StorefrontConfig = {
      ...data.config,
      theme: input.proposal.theme ? { ...data.config.theme, ...input.proposal.theme } : data.config.theme,
      header: input.proposal.header ? { ...data.config.header, ...input.proposal.header } : data.config.header,
      seo: input.proposal.seo ? { ...data.config.seo, ...input.proposal.seo } : data.config.seo,
    } as StorefrontConfig;
    await db.transaction(async tx => {
      await tx.insert(storefrontSettings).values({ businessId: input.businessId, draftConfig: config, isPublished: false })
        .onConflictDoUpdate({ target: storefrontSettings.businessId, set: { draftConfig: config, updatedAt: new Date() } });
      await tx.delete(storefrontPages).where(eq(storefrontPages.businessId, input.businessId));
      await tx.insert(storefrontPages).values(pages.map((page, index) => ({
        ...page, businessId: input.businessId, sortOrder: index, isHome: page.kind === "home",
      })));
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "storefront.ai_proposal_applied",
        entityType: "storefront", metadata: { scope: input.scope, provider: input.proposal.provider, pageCount: pages.length },
      });
    });
    return { success: true as const, pages: await loadDraftPages(db, input.businessId), config };
  }),

  domain: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const [domain] = await db.select().from(storefrontDomains)
      .where(eq(storefrontDomains.businessId, input.businessId)).limit(1);
    return domain ?? null;
  }),

  saveDomain: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    subdomain: z.string().trim().max(60).regex(/^[a-z0-9-]*$/).default(""),
    customDomain: z.string().trim().max(180).regex(/^[a-z0-9.-]*$/).default(""),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const plan = await getBusinessPlan(db, input.businessId);
    if (input.customDomain && !plan.customDomain) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Custom domains require the Growth plan or above." });
    }
    if (input.subdomain) {
      if (input.subdomain.length < 3 || RESERVED_SUBDOMAINS.has(input.subdomain) || input.subdomain.startsWith("-") || input.subdomain.endsWith("-")) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a different subdomain." });
      }
      const [taken] = await db.select({ id: storefrontDomains.id }).from(storefrontDomains)
        .where(and(eq(storefrontDomains.subdomain, input.subdomain), ne(storefrontDomains.businessId, input.businessId))).limit(1);
      if (taken) throw new TRPCError({ code: "CONFLICT", message: "That subdomain is already in use." });
    }
    if (input.customDomain) {
      if (!input.customDomain.includes(".") || input.customDomain.startsWith(".") || input.customDomain.endsWith(".")) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Enter a valid domain name, such as shop.example.com." });
      }
      const [taken] = await db.select({ id: storefrontDomains.id }).from(storefrontDomains)
        .where(and(eq(storefrontDomains.customDomain, input.customDomain), ne(storefrontDomains.businessId, input.businessId))).limit(1);
      if (taken) throw new TRPCError({ code: "CONFLICT", message: "That domain is already connected to another business." });
    }
    const [existing] = await db.select().from(storefrontDomains).where(eq(storefrontDomains.businessId, input.businessId)).limit(1);
    const token = existing?.customDomain === input.customDomain && existing.verificationToken
      ? existing.verificationToken
      : `naijashop-verify=${randomBytes(16).toString("hex")}`;
    const status = input.customDomain ? (existing?.customDomain === input.customDomain && existing.status === "verified" ? "verified" : "pending") : "none";
    const [saved] = await db.insert(storefrontDomains).values({
      businessId: input.businessId, subdomain: input.subdomain, customDomain: input.customDomain,
      verificationToken: input.customDomain ? token : "", status,
      verifiedAt: status === "verified" ? existing?.verifiedAt ?? new Date() : null,
    }).onConflictDoUpdate({
      target: storefrontDomains.businessId,
      set: {
        subdomain: input.subdomain, customDomain: input.customDomain,
        verificationToken: input.customDomain ? token : "", status,
        verifiedAt: status === "verified" ? existing?.verifiedAt ?? new Date() : null,
        updatedAt: new Date(),
      },
    }).returning();
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "storefront.domain_updated",
      entityType: "storefront", metadata: { subdomain: input.subdomain, customDomain: input.customDomain, status },
    });
    return saved;
  }),

  verifyDomain: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const [domain] = await db.select().from(storefrontDomains)
      .where(eq(storefrontDomains.businessId, input.businessId)).limit(1);
    if (!domain?.customDomain) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Add a custom domain before verifying it." });
    const host = `_naijashop-verification.${domain.customDomain}`;
    let verified = false;
    let detail = "";
    try {
      const records = await resolveTxt(host);
      verified = records.some(parts => parts.join("").trim() === domain.verificationToken);
      detail = verified ? "TXT record matched." : "TXT record was found but did not match the verification token.";
    } catch (error) {
      detail = error instanceof Error ? error.message : "The DNS TXT record could not be read.";
    }
    if (!verified) {
      try {
        const cnames = await resolveCname(domain.customDomain);
        if (cnames.some(value => value.includes("naijashop"))) {
          verified = true;
          detail = "CNAME record points to NaijaShop.";
        }
      } catch {
        // A missing CNAME is not an error when the TXT record is the chosen method.
      }
    }
    const [saved] = await db.update(storefrontDomains).set({
      status: verified ? "verified" : "failed",
      lastCheckedAt: new Date(), verifiedAt: verified ? new Date() : null, updatedAt: new Date(),
    }).where(eq(storefrontDomains.businessId, input.businessId)).returning();
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "storefront.domain_verification",
      entityType: "storefront", metadata: { customDomain: domain.customDomain, verified, detail },
    });
    return { ...saved, verified, detail };
  }),

  removeDomain: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    await db.delete(storefrontDomains).where(eq(storefrontDomains.businessId, input.businessId));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "storefront.domain_removed", entityType: "storefront",
    });
    return { success: true as const };
  }),

  pageTemplate: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    kind: z.enum(["home", "about", "shop", "services", "booking", "contact", "faq", "policy", "work", "listings", "menu", "gallery", "custom"]),
    title: z.string().trim().min(1).max(120).optional(),
  })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const data = await contextFor(db, input.businessId);
    const existingSlugs = new Set(data.pages.map(page => page.slug));
    const inferredKind = input.kind === "custom" && input.title ? pageKindFromTitle(input.title) : input.kind;
    const title = input.title?.trim() || (input.kind === "custom" ? "New page" : input.kind.charAt(0).toUpperCase() + input.kind.slice(1));
    let slug = slugifyPage(title);
    let counter = 2;
    while (existingSlugs.has(slug)) slug = `${slugifyPage(title)}-${counter++}`;
    const sectionsFor = (types: StorefrontSection["type"][]) => types.map((type, index) =>
      applyDesignToSection(defaultSection(type, data.context, `${type}-${randomBytes(3).toString("hex")}`), type, index, data.context));
    // New pages inherit the selected template recipe so the design identity holds
    // across every page the merchant adds, not only the generated home page.
    const design = storefrontDesignFor({
      designKey: data.loaded.snapshot?.designKey ?? data.config.designRecipe ?? null,
      industrySlug: data.loaded.snapshot?.industrySlug ?? data.business?.industryId ?? null,
      industryGroup: data.loaded.snapshot?.industryGroup ?? data.context.industryGroup,
    });
    const plannedTypes = storefrontPagePlan(inferredKind as StorefrontPageKind, design, data.context.industryGroup);
    const pageTypes: StorefrontSection["type"][] = plannedTypes.includes("hero")
      ? plannedTypes
      : ["hero", ...plannedTypes];
    const serviceItemsByGroup: Record<string, string[]> = {
      Commerce: ["Personal styling", "Fit and sizing", "Repairs and care", "Custom orders"],
      "Food & hospitality": ["Private dining", "Catering", "Event bookings", "Chef's table"],
      "Property & mobility": ["Property search", "Viewings", "Valuations", "Property management"],
      "Creative & professional": ["Discovery call", "Project scoping", "Strategy sprint", "Ongoing retainer"],
      Services: ["Consultation", "Signature appointment", "Home or site visit", "Aftercare"],
    };
    const serviceItems = (serviceItemsByGroup[data.context.industryGroup] ?? serviceItemsByGroup.Services)
      .map(title => ({ title, subtitle: "Clear scope and a defined next step" }));
    const sections = sectionsFor(pageTypes).map(section => {
      if (section.type === "hero") {
        const action = inferredKind === "services" || inferredKind === "booking"
          ? { ctaLabel: "Book a time", ctaHref: "/booking" }
          : inferredKind === "shop"
            ? { ctaLabel: "Browse the shop", ctaHref: "/shop" }
            : { ctaLabel: "Get in touch", ctaHref: "/contact" };
        return { ...section, content: { ...section.content, ...action, eyebrow: `${data.context.industryName.toUpperCase()} / ${title.toUpperCase()}`, title, subtitle: `${title} at ${data.business!.name}, presented with clarity and care.` } };
      }
      if (section.type === "services") {
        return { ...section, content: { ...section.content, items: serviceItems } };
      }
      return section;
    });
    return {
      slug,
      title,
      navLabel: title.slice(0, 40),
      kind: inferredKind,
      visible: true,
      seoTitle: `${title} — ${data.business!.name}`,
      seoDescription: "",
      sections,
    };
  }),
});
