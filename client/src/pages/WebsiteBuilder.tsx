import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Check, ChevronDown, ChevronRight, Copy, Eye, EyeOff,
  Globe2, GripVertical, Image as ImageIcon, Layers3, LayoutTemplate, Monitor, Palette, Plus, Redo2,
  RotateCcw, Save, Settings2, Smartphone, Sparkles, Tablet, Trash2, Undo2, WandSparkles, X,
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { StorefrontPageRenderer } from "@/components/storefront/StorefrontPageRenderer";
import type { MarketplaceTemplate } from "@/components/template/types";
import {
  defaultSection, newSectionId, slugifyPage, type StorefrontPageRecord, type StorefrontSection,
  type StorefrontSectionContent, type StorefrontSectionType, type StorefrontTheme,
} from "../../../shared/storefrontContent";
import type { StorefrontConfig } from "../../../drizzle/schema";
import { storefrontDesignFor } from "../../../shared/storefrontDesign";
import "./websiteBuilder.css";

type Device = "desktop" | "tablet" | "mobile";
type Doc = { config: StorefrontConfig; pages: StorefrontPageRecord[] };
type PageKind = StorefrontPageRecord["kind"];

const PAGE_KINDS: Array<{ value: PageKind; label: string }> = [
  { value: "home", label: "Home" },
  { value: "about", label: "About" },
  { value: "shop", label: "Shop / catalogue" },
  { value: "services", label: "Services" },
  { value: "booking", label: "Booking" },
  { value: "contact", label: "Contact" },
  { value: "faq", label: "FAQ" },
  { value: "policy", label: "Policy" },
  { value: "work", label: "Portfolio / work" },
  { value: "listings", label: "Listings" },
  { value: "menu", label: "Menu" },
  { value: "gallery", label: "Gallery" },
  { value: "custom", label: "Custom page" },
];

function cloneDoc(doc: Doc): Doc {
  return JSON.parse(JSON.stringify(doc)) as Doc;
}

function pagePayload(pages: StorefrontPageRecord[]) {
  return pages.map((page, index) => ({
    slug: page.slug,
    title: page.title,
    navLabel: page.navLabel,
    kind: page.kind,
    visible: page.visible,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    sections: page.sections,
    sortOrder: index,
    isHome: page.kind === "home",
  }));
}

type ThemePreset = { name: string; theme: Partial<StorefrontTheme> };

const THEME_PRESETS: ThemePreset[] = [
  { name: "Editorial ivory", theme: { paperColor: "#F7F3EC", inkColor: "#1D1A17", softColor: "#EFE7DA", accentColor: "#B58A4A", primaryColor: "#1D1A17", fontFamily: "serif", headingFont: "serif", buttonStyle: "solid", radius: 2, sectionSpacing: 1 } },
  { name: "Midnight glass", theme: { paperColor: "#0E1110", inkColor: "#F2EFE8", softColor: "#171C1A", accentColor: "#8FB7A1", primaryColor: "#F2EFE8", fontFamily: "sans", headingFont: "display", buttonStyle: "outline", radius: 14, sectionSpacing: 2 } },
  { name: "Lagos coral", theme: { paperColor: "#FFF8F1", inkColor: "#211A17", softColor: "#FBE6D8", accentColor: "#E85D3F", primaryColor: "#B83E28", fontFamily: "sans", headingFont: "display", buttonStyle: "pill", radius: 22, sectionSpacing: 1 } },
  { name: "Sage atelier", theme: { paperColor: "#F3F1E8", inkColor: "#22302A", softColor: "#E1E5D5", accentColor: "#6E8B6B", primaryColor: "#2F4A3C", fontFamily: "serif", headingFont: "sans", buttonStyle: "sharp", radius: 0, sectionSpacing: 2 } },
  { name: "Mono studio", theme: { paperColor: "#FAFAF8", inkColor: "#111111", softColor: "#EDEDE8", accentColor: "#111111", primaryColor: "#111111", fontFamily: "sans", headingFont: "sans", buttonStyle: "sharp", radius: 0, sectionSpacing: 1 } },
  { name: "Gold hour", theme: { paperColor: "#17130F", inkColor: "#F5EBDC", softColor: "#241D17", accentColor: "#C9A35C", primaryColor: "#F5EBDC", fontFamily: "serif", headingFont: "serif", buttonStyle: "outline", radius: 4, sectionSpacing: 3 } },
];

function statusPill(label: string, tone: "green" | "coral" | "neutral" = "neutral") {
  return <span className={`wb-pill wb-pill-${tone}`}>{label}</span>;
}

type ImagePurpose = "logo" | "hero" | "website" | "document";

function useImageUploader(businessId: number | undefined) {
  const mutation = trpc.media.upload.useMutation();
  const [error, setError] = useState("");
  const upload = async (file: File, purpose: ImagePurpose) => {
    if (!businessId) throw new Error("Choose a business before uploading images.");
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) throw new Error("Use a JPG, PNG, WebP or AVIF image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Images must be smaller than 5 MB.");
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("The image could not be read."));
      reader.readAsDataURL(file);
    });
    setError("");
    try {
      const asset = await mutation.mutateAsync({
        businessId, purpose, fileName: file.name,
        contentType: file.type as "image/jpeg" | "image/png" | "image/webp" | "image/avif", dataBase64,
      });
      return asset.url;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The image could not be uploaded.");
      throw caught;
    }
  };
  return { upload, pending: mutation.isPending, error };
}

function ImageField({ label, value, onChange, businessId, purpose }: {
  label: string; value: string | null | undefined; onChange: (value: string | null) => void;
  businessId: number | undefined; purpose: ImagePurpose;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploader = useImageUploader(businessId);
  const [localError, setLocalError] = useState("");
  return <div className="wb-image-field">
    <label>{label}
      <div className="wb-image-row">
        <input value={value ?? ""} onChange={event => onChange(event.target.value || null)} placeholder="https://…" />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploader.pending || !businessId}>{uploader.pending ? "Uploading…" : "Upload"}</button>
      </div>
    </label>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try { onChange(await uploader.upload(file, purpose)); setLocalError(""); }
      catch (caught) { setLocalError(caught instanceof Error ? caught.message : "Upload failed."); }
    }} />
    {value && <div className="wb-image-preview"><img src={value} alt="" /><button type="button" onClick={() => onChange(null)}>Remove</button></div>}
    {(localError || uploader.error) && <small className="wb-field-error">{localError || uploader.error}</small>}
  </div>;
}

function ImageAppendButton({ label, businessId, purpose, onUploaded }: {
  label: string; businessId: number | undefined; purpose: ImagePurpose; onUploaded: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploader = useImageUploader(businessId);
  const [error, setError] = useState("");
  return <div className="wb-image-append">
    <button type="button" onClick={() => inputRef.current?.click()} disabled={uploader.pending || !businessId}>{uploader.pending ? "Uploading…" : label}</button>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={async event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try { onUploaded(await uploader.upload(file, purpose)); setError(""); }
      catch (caught) { setError(caught instanceof Error ? caught.message : "Upload failed."); }
    }} />
    {(error || uploader.error) && <small className="wb-field-error">{error || uploader.error}</small>}
  </div>;
}

export default function WebsiteBuilder() {
  const utils = trpc.useUtils();
  const businessesQuery = trpc.businesses.list.useQuery();
  const [businessId, setBusinessId] = useState<number | undefined>();
  useEffect(() => {
    if (businessId === undefined && businessesQuery.data?.length) setBusinessId(businessesQuery.data[0].id);
  }, [businessesQuery.data, businessId]);

  const stateQuery = trpc.websiteBuilder.state.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId), retry: false });
  const saveDraft = trpc.storefront.saveDraft.useMutation();
  const publishSite = trpc.storefront.publish.useMutation();
  const unpublishSite = trpc.storefront.unpublish.useMutation();
  const revisionsQuery = trpc.storefront.revisions.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const restoreRevision = trpc.storefront.restoreRevision.useMutation();
  const previewLink = trpc.storefront.previewLink.useMutation();
  const generate = trpc.websiteBuilder.generate.useMutation();
  const applyProposal = trpc.websiteBuilder.applyProposal.useMutation();
  const saveDomain = trpc.websiteBuilder.saveDomain.useMutation();
  const verifyDomain = trpc.websiteBuilder.verifyDomain.useMutation();
  const removeDomain = trpc.websiteBuilder.removeDomain.useMutation();
  const enquiryMutation = trpc.storefront.submitEnquiry.useMutation();

  const [doc, setDoc] = useState<Doc | null>(null);
  const [loadedFor, setLoadedFor] = useState<number | null>(null);
  const [activeSlug, setActiveSlug] = useState("home");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [tab, setTab] = useState<"sections" | "design" | "seo" | "domain" | "revisions" | "ai">("sections");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [history, setHistory] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [dragSectionId, setDragSectionId] = useState<string | null>(null);
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState("");
  const [newPageKind, setNewPageKind] = useState<PageKind>("custom");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiScope, setAiScope] = useState<"site" | "page" | "section">("page");
  const [proposal, setProposal] = useState<Awaited<ReturnType<typeof generate.mutateAsync>> | null>(null);
  const [previewPath, setPreviewPath] = useState("");
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const docRef = useRef<Doc | null>(null);
  docRef.current = doc;

  useEffect(() => {
    if (!stateQuery.data || !businessId) return;
    if (loadedFor === businessId) return;
    const next = cloneDoc({ config: stateQuery.data.config, pages: stateQuery.data.pages });
    setDoc(next);
    setLoadedFor(businessId);
    setDirty(false);
    setHistory([]);
    setFuture([]);
    setSelectedSectionId(null);
    setActiveSlug(next.pages.find(page => page.isHome)?.slug ?? next.pages[0]?.slug ?? "home");
  }, [stateQuery.data, businessId, loadedFor]);

  const state = stateQuery.data;
  const template = (state?.template ?? null) as MarketplaceTemplate | null;
  const activePage = doc?.pages.find(page => page.slug === activeSlug) ?? doc?.pages[0] ?? null;
  const selectedSection = activePage?.sections.find(section => section.id === selectedSectionId) ?? null;
  const context = useMemo(() => ({
    businessName: state?.business?.name ?? "Your business",
    industryName: state?.industry?.name ?? template?.industryName ?? "Business",
    industryGroup: state?.industry?.group ?? template?.industryGroup ?? "Commerce",
    modules: state?.industry?.modules ?? template?.designConfig?.modules ?? [],
    categories: template?.sampleContent?.categories ?? state?.industry?.modules ?? [],
    heroTitle: doc?.config.heroTitle,
    heroSubtitle: doc?.config.heroSubtitle,
    ctaLabel: doc?.config.ctaLabel,
    heroImageUrl: doc?.config.heroImageUrl,
    logoUrl: doc?.config.logoUrl,
    phone: state?.business?.phone,
    email: state?.business?.contactEmail,
    address: state?.business?.address,
    city: state?.business?.city,
    state: state?.business?.state,
  }), [state, template, doc?.config]);

  const lastHistory = useRef<{ key: string; at: number }>({ key: "", at: 0 });
  // Continuous typing in one field coalesces into a single undo step. Structural
  // edits (add, duplicate, reorder, delete) always record so undo steps one action
  // at a time instead of jumping back past several changes.
  const pushHistory = (current: Doc | null, coalesceKey?: string) => {
    if (!current) return;
    const now = Date.now();
    if (coalesceKey && lastHistory.current.key === coalesceKey && now - lastHistory.current.at < 900) {
      lastHistory.current = { key: coalesceKey, at: now };
      setFuture([]);
      return;
    }
    lastHistory.current = { key: coalesceKey ?? "", at: now };
    setHistory(previous => [...previous.slice(-39), cloneDoc(current)]);
    setFuture([]);
  };

  const update = (next: Doc, record = true, coalesceKey?: string) => {
    if (!doc) return;
    if (record) pushHistory(doc, coalesceKey);
    setDoc(next);
    setDirty(true);
    setError("");
  };

  const updatePage = (slug: string, patch: Partial<StorefrontPageRecord>, record = true) => {
    if (!doc) return;
    update({ ...doc, pages: doc.pages.map(page => page.slug === slug ? { ...page, ...patch } : page) }, record);
    if (patch.slug && patch.slug !== slug && activeSlug === slug) setActiveSlug(patch.slug);
  };

  const updateSection = (sectionId: string, patch: Partial<StorefrontSection>, record = true, coalesceKey?: string) => {
    if (!doc || !activePage) return;
    update({
      ...doc,
      pages: doc.pages.map(page => page.slug === activePage.slug
        ? { ...page, sections: page.sections.map(section => section.id === sectionId ? { ...section, ...patch } : section) }
        : page),
    }, record, coalesceKey);
  };

  const updateSectionContent = (sectionId: string, patch: Partial<StorefrontSectionContent>) => {
    if (!selectedSection) return;
    updateSection(sectionId, { content: { ...selectedSection.content, ...patch } }, true, `content:${sectionId}:${Object.keys(patch).sort().join(",")}`);
  };

  const updateSectionContentById = (sectionId: string, field: string, value: string) => {
    const pageId = activePage?.id;
    if (!doc || pageId === undefined) return;
    const section = doc.pages.find(page => page.id === pageId)?.sections.find(item => item.id === sectionId);
    if (!section) return;
    update({
      ...doc,
      pages: doc.pages.map(page => page.id !== pageId ? page : {
        ...page,
        sections: page.sections.map(item => item.id !== sectionId ? item : { ...item, content: { ...item.content, [field]: value } }),
      }),
    }, true, `inline:${sectionId}:${field}`);
  };

  const updateTheme = (patch: Partial<StorefrontTheme>) => {
    if (!doc) return;
    update({ ...doc, config: { ...doc.config, theme: { ...(doc.config.theme as StorefrontTheme), ...patch } } }, true, `theme:${Object.keys(patch).sort().join(",")}`);
  };

  const updateHeader = (patch: Partial<NonNullable<StorefrontConfig["header"]>>) => {
    if (!doc) return;
    update({ ...doc, config: { ...doc.config, header: { ...doc.config.header!, ...patch } } }, true, `header:${Object.keys(patch).sort().join(",")}`);
  };

  const updateFooter = (patch: Partial<NonNullable<StorefrontConfig["footer"]>>) => {
    if (!doc) return;
    update({ ...doc, config: { ...doc.config, footer: { ...doc.config.footer!, ...patch } } }, true, `footer:${Object.keys(patch).sort().join(",")}`);
  };

  const updateSeo = (patch: Partial<NonNullable<StorefrontConfig["seo"]>>) => {
    if (!doc) return;
    update({ ...doc, config: { ...doc.config, seo: { ...doc.config.seo!, ...patch } } }, true, `seo:${Object.keys(patch).sort().join(",")}`);
  };

  const undo = () => {
    if (!history.length || !doc) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setFuture(current => [cloneDoc(doc), ...current].slice(0, 40));
    setDoc(cloneDoc(previous));
    setDirty(true);
  };
  const redo = () => {
    if (!future.length || !doc) return;
    const next = future[0];
    setFuture(future.slice(1));
    setHistory(current => [...current, cloneDoc(doc)].slice(-40));
    setDoc(cloneDoc(next));
    setDirty(true);
  };

  const unpublish = async () => {
    if (!businessId || !window.confirm("Unpublish this website? Visitors will see a not-found page until you publish again.")) return;
    try {
      await unpublishSite.mutateAsync({ businessId });
      setNotice("Website unpublished. Your draft and revisions are unchanged.");
      await utils.websiteBuilder.state.invalidate({ businessId });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The website could not be unpublished.");
    }
  };

  const save = async (publish = false) => {
    if (!doc || !businessId) return;
    setError("");
    setNotice("");
    const payload = { businessId, config: doc.config, pages: pagePayload(doc.pages) };
    try {
      if (publish) {
        const result = await publishSite.mutateAsync(payload);
        setDoc({ ...doc, pages: result.pages });
        setDirty(false);
        setNotice(`Published revision ${result.revision}. Your website is live.`);
        await utils.websiteBuilder.state.invalidate({ businessId });
        await utils.storefront.revisions.invalidate({ businessId });
      } else {
        const result = await saveDraft.mutateAsync(payload);
        setDoc({ ...doc, pages: result.pages });
        setDirty(false);
        setNotice("Draft saved.");
        await utils.websiteBuilder.state.invalidate({ businessId });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The website could not be saved.");
    }
  };

  const addSection = (entry: { type: StorefrontSectionType; content?: Partial<StorefrontSectionContent> }) => {
    if (!doc || !activePage) return;
    const section = defaultSection(entry.type, context, newSectionId(entry.type));
    if (entry.content) section.content = { ...section.content, ...entry.content };
    const sections = [...activePage.sections, section];
    updatePage(activePage.slug, { sections });
    setSelectedSectionId(section.id);
  };

  const duplicateSection = (section: StorefrontSection) => {
    if (!doc || !activePage) return;
    const copy = { ...JSON.parse(JSON.stringify(section)) as StorefrontSection, id: newSectionId(section.type) };
    const index = activePage.sections.findIndex(item => item.id === section.id);
    const sections = [...activePage.sections];
    sections.splice(index + 1, 0, copy);
    updatePage(activePage.slug, { sections });
    setSelectedSectionId(copy.id);
  };

  const removeSection = (sectionId: string) => {
    if (!doc || !activePage) return;
    updatePage(activePage.slug, { sections: activePage.sections.filter(section => section.id !== sectionId) });
    setSelectedSectionId(null);
  };

  const moveSection = (sectionId: string, direction: -1 | 1) => {
    if (!doc || !activePage) return;
    const index = activePage.sections.findIndex(section => section.id === sectionId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= activePage.sections.length) return;
    const sections = [...activePage.sections];
    [sections[index], sections[target]] = [sections[target], sections[index]];
    updatePage(activePage.slug, { sections });
  };

  const dropSection = (targetId: string) => {
    if (!doc || !activePage || !dragSectionId || dragSectionId === targetId) return;
    const sections = [...activePage.sections];
    const from = sections.findIndex(section => section.id === dragSectionId);
    const to = sections.findIndex(section => section.id === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = sections.splice(from, 1);
    sections.splice(to, 0, moved);
    updatePage(activePage.slug, { sections });
    setDragSectionId(null);
  };

  const addPage = async () => {
    if (!businessId || !newPageTitle.trim()) return;
    try {
      const created = await utils.websiteBuilder.pageTemplate.fetch({ businessId, kind: newPageKind, title: newPageTitle.trim() });
      const kind = (created.kind as PageKind) === "home" && doc?.pages.some(page => page.isHome) ? "custom" : created.kind as PageKind;
      const baseSlug = slugifyPage(newPageTitle.trim());
      const existingSlugs = new Set((doc?.pages ?? []).map(page => page.slug));
      let slug = baseSlug;
      let counter = 2;
      while (existingSlugs.has(slug)) slug = `${baseSlug}-${counter++}`;
      const page: StorefrontPageRecord = {
        id: Date.now(), businessId, slug, title: newPageTitle.trim(),
        navLabel: newPageTitle.trim().slice(0, 40), kind, sortOrder: doc?.pages.length ?? 0,
        visible: true, isHome: kind === "home", seoTitle: created.seoTitle,
        seoDescription: created.seoDescription, sections: created.sections,
      };
      const pages = [...(doc?.pages ?? []), page];
      update({ ...doc!, pages });
      setActiveSlug(page.slug);
      setNewPageOpen(false);
      setNewPageTitle("");
      setNewPageKind("custom");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The page could not be created.");
    }
  };

  const duplicatePage = (page: StorefrontPageRecord) => {
    if (!doc) return;
    const slug = `${page.slug}-copy`;
    const copy: StorefrontPageRecord = {
      ...JSON.parse(JSON.stringify(page)) as StorefrontPageRecord,
      id: Date.now(), slug, title: `${page.title} copy`, navLabel: `${page.navLabel} copy`,
      isHome: false, kind: page.kind === "home" ? "custom" : page.kind, sortOrder: doc.pages.length,
    };
    update({ ...doc, pages: [...doc.pages, copy] });
    setActiveSlug(slug);
  };

  const removePage = (page: StorefrontPageRecord) => {
    if (!doc) return;
    if (page.kind === "home") { setError("The home page cannot be deleted. Change another page to Home first."); return; }
    if (doc.pages.length <= 1) { setError("A website needs at least one page."); return; }
    const pages = doc.pages.filter(item => item.slug !== page.slug).map((item, index) => ({ ...item, sortOrder: index }));
    update({ ...doc, pages });
    if (activeSlug === page.slug) setActiveSlug(pages.find(item => item.isHome)?.slug ?? pages[0].slug);
  };

  const movePage = (page: StorefrontPageRecord, direction: -1 | 1) => {
    if (!doc) return;
    const index = doc.pages.findIndex(item => item.slug === page.slug);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= doc.pages.length) return;
    const pages = [...doc.pages];
    [pages[index], pages[target]] = [pages[target], pages[index]];
    update({ ...doc, pages: pages.map((item, order) => ({ ...item, sortOrder: order })) });
  };

  const makeHome = (page: StorefrontPageRecord) => {
    if (!doc) return;
    update({ ...doc, pages: doc.pages.map(item => ({ ...item, kind: item.slug === page.slug ? "home" : item.kind === "home" ? "custom" : item.kind, isHome: item.slug === page.slug })) });
  };

  const generateProposal = async () => {
    if (!businessId || !aiPrompt.trim()) return;
    setError(""); setProposal(null);
    try {
      const result = await generate.mutateAsync({
        businessId, prompt: aiPrompt.trim(), scope: aiScope,
        pageSlug: activePage?.slug, sectionId: selectedSection?.id,
      });
      setProposal(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The AI suggestion could not be generated.");
    }
  };

  const applyAiProposal = async () => {
    if (!businessId || !proposal) return;
    try {
      const result = await applyProposal.mutateAsync({
        businessId, scope: aiScope, pageSlug: activePage?.slug, sectionId: selectedSection?.id,
        proposal: { summary: proposal.summary, pages: proposal.pages, theme: proposal.theme, header: proposal.header, seo: proposal.seo, provider: proposal.provider },
      });
      setDoc({ config: result.config, pages: result.pages });
      setDirty(true);
      setProposal(null);
      setNotice("AI changes applied to your draft. Review the preview, then save or publish.");
      setActiveSlug(result.pages.find(page => page.slug === activeSlug)?.slug ?? result.pages.find(page => page.isHome)?.slug ?? result.pages[0]?.slug ?? "home");
      await utils.websiteBuilder.state.invalidate({ businessId });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The suggestion could not be applied.");
    }
  };

  const createPreviewLink = async () => {
    if (!businessId) return;
    try {
      const result = await previewLink.mutateAsync({ businessId });
      setPreviewPath(result.path);
      setNotice("Preview link created. It is valid for seven days.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "A preview link could not be created.");
    }
  };

  const saveDomainSettings = async () => {
    if (!businessId || !doc?.config.domain) return;
    try {
      await saveDomain.mutateAsync({
        businessId, subdomain: doc.config.domain.subdomain, customDomain: doc.config.domain.customDomain,
      });
      setNotice("Domain settings saved.");
      await utils.websiteBuilder.state.invalidate({ businessId });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Domain settings could not be saved.");
    }
  };

  const checkDomain = async () => {
    if (!businessId) return;
    try {
      const result = await verifyDomain.mutateAsync({ businessId });
      setNotice(result.verified ? "Domain verified." : `Verification not complete: ${result.detail}`);
      await utils.websiteBuilder.state.invalidate({ businessId });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The domain could not be verified.");
    }
  };

  const restore = async (revisionId: number) => {
    if (!businessId) return;
    try {
      await restoreRevision.mutateAsync({ businessId, revisionId });
      setNotice("Revision restored and published.");
      await utils.websiteBuilder.state.invalidate({ businessId });
      setLoadedFor(null);
      await revisionsQuery.refetch();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The revision could not be restored.");
    }
  };

  if (!businessesQuery.isLoading && !businessesQuery.data?.length) {
    return <div className="wb-shell"><div className="wb-empty">
      <h1>Create a business first</h1>
      <p>The website builder works from a business profile, industry and template selection.</p>
      <Link href="/onboarding" className="wb-primary">Start onboarding <ArrowUpRight size={15} /></Link>
    </div></div>;
  }

  if (stateQuery.error) {
    return <div className="wb-shell"><div className="wb-empty"><h1>We could not open the builder</h1><p>{stateQuery.error.message}</p><button type="button" className="wb-primary" onClick={() => stateQuery.refetch()}>Try again</button></div></div>;
  }
  if (stateQuery.isLoading || !doc) {
    return <div className="wb-shell"><div className="wb-empty"><span className="wb-spinner" /><h1>Loading the studio</h1><p>Bringing together your template, pages and content.</p></div></div>;
  }

  const library = state?.sectionLibrary ?? [];
  const domain = state?.domain;

  return <div className="wb-shell">
    <header className="wb-topbar">
      <div className="wb-topbar-left">
        <Link href="/merchant" className="wb-back" aria-label="Back to workspace"><ArrowLeft size={17} /></Link>
        <div>
          <span className="wb-eyebrow">WEBSITE STUDIO / {state?.industry?.name?.toUpperCase() ?? "BUSINESS"}</span>
          <h1>{state?.business?.name ?? "Your business"}</h1>
        </div>
        <div className="wb-status">
          {dirty ? statusPill("Unsaved changes", "coral") : statusPill(state?.isPublished ? "Published" : "Draft", state?.isPublished ? "green" : "neutral")}
        </div>
      </div>
      <div className="wb-topbar-right">
        {businessesQuery.data && businessesQuery.data.length > 1 && <select value={businessId} onChange={event => { setBusinessId(Number(event.target.value)); setLoadedFor(null); }} aria-label="Switch business">{businessesQuery.data.map(business => <option key={business.id} value={business.id}>{business.name}</option>)}</select>}
        <div className="wb-devices" role="group" aria-label="Preview device">
          <button type="button" className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")} aria-label="Desktop preview"><Monitor size={16} /></button>
          <button type="button" className={device === "tablet" ? "active" : ""} onClick={() => setDevice("tablet")} aria-label="Tablet preview"><Tablet size={16} /></button>
          <button type="button" className={device === "mobile" ? "active" : ""} onClick={() => setDevice("mobile")} aria-label="Mobile preview"><Smartphone size={16} /></button>
        </div>
        <button type="button" className="wb-icon" onClick={undo} disabled={!history.length} aria-label="Undo"><Undo2 size={16} /></button>
        <button type="button" className="wb-icon" onClick={redo} disabled={!future.length} aria-label="Redo"><Redo2 size={16} /></button>
        <button type="button" className="wb-secondary" onClick={createPreviewLink}><Eye size={15} /> Preview link</button>
        <button type="button" className="wb-secondary" onClick={() => save(false)} disabled={saveDraft.isPending}><Save size={15} /> {saveDraft.isPending ? "Saving…" : "Save draft"}</button>
        {state?.isPublished && <button type="button" className="wb-secondary" onClick={unpublish} disabled={unpublishSite.isPending}>{unpublishSite.isPending ? "Unpublishing…" : "Unpublish"}</button>}
        <button type="button" className="wb-primary" onClick={() => { setError(""); setPublishOpen(true); }} disabled={publishSite.isPending}><Globe2 size={15} /> Publish</button>
      </div>
    </header>

    {(notice || error) && <div className={`wb-banner ${error ? "is-error" : ""}`} role="status">{error ? <X size={14} /> : <Check size={14} />}<span>{error || notice}</span><button type="button" onClick={() => { setNotice(""); setError(""); }} aria-label="Dismiss"><X size={14} /></button></div>}

    <div className="wb-layout">
      <aside className="wb-left">
        {template && (() => {
          const design = storefrontDesignFor(template);
          return <div className="wb-template-handoff" data-testid="builder-template-handoff">
            <div className="selected-template-card">
              <strong>{template.name}</strong>
              <span>{template.industryName} · {design.label}</span>
              <Link href="/templates">Change template</Link>
            </div>
            <dl>
              <div><dt>Template version</dt><dd>v{template.version}</dd></div>
              <div><dt>Hero structure</dt><dd>{design.hero} / {design.heroLayout}</dd></div>
              <div><dt>Navigation</dt><dd>{design.nav}</dd></div>
              <div><dt>Cards</dt><dd>{design.content} / {design.cardLayout}</dd></div>
              <div><dt>Typography</dt><dd>{design.type}</dd></div>
            </dl>
            <p>{template.designConfig.sections.length} sections and sample content transferred from the marketplace.</p>
          </div>;
        })()}
        <div className="wb-panel-head"><span>PAGES / {doc.pages.length}</span><button type="button" onClick={() => setNewPageOpen(true)} aria-label="Add page"><Plus size={15} /></button></div>
        <div className="wb-pages">
          {doc.pages.map((page, index) => <div key={page.slug} className={`wb-page ${page.slug === activeSlug ? "active" : ""} ${page.visible ? "" : "is-hidden"}`}>
            <button type="button" className="wb-page-main" onClick={() => { setActiveSlug(page.slug); setSelectedSectionId(null); }}>
              <span className="wb-page-index">{String(index + 1).padStart(2, "0")}</span>
              <span><strong>{page.navLabel}</strong><small>/{page.slug} · {page.sections.filter(section => section.visible).length} sections</small></span>
            </button>
            <div className="wb-page-actions">
              <button type="button" onClick={() => updatePage(page.slug, { visible: !page.visible })} aria-label={page.visible ? "Hide page" : "Show page"}>{page.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button>
              <button type="button" onClick={() => movePage(page, -1)} disabled={index === 0} aria-label="Move page up"><ArrowUp size={13} /></button>
              <button type="button" onClick={() => movePage(page, 1)} disabled={index === doc.pages.length - 1} aria-label="Move page down"><ArrowDown size={13} /></button>
              {!page.isHome && <button type="button" onClick={() => makeHome(page)} aria-label="Make home page"><LayoutTemplate size={13} /></button>}
              <button type="button" onClick={() => duplicatePage(page)} aria-label="Duplicate page"><Copy size={13} /></button>
              {!page.isHome && <button type="button" onClick={() => removePage(page)} aria-label="Delete page"><Trash2 size={13} /></button>}
            </div>
          </div>)}
        </div>
        {newPageOpen && <div className="wb-new-page">
          <label>Page title<input value={newPageTitle} onChange={event => setNewPageTitle(event.target.value)} placeholder="e.g. Our services" /></label>
          <label>Page type<select value={newPageKind} onChange={event => setNewPageKind(event.target.value as PageKind)}>{PAGE_KINDS.map(kind => <option key={kind.value} value={kind.value}>{kind.label}</option>)}</select></label>
          <div><button type="button" className="wb-secondary" onClick={() => setNewPageOpen(false)}>Cancel</button><button type="button" className="wb-primary" onClick={addPage} disabled={!newPageTitle.trim()}>Add page</button></div>
        </div>}

        <div className="wb-panel-head"><span>SECTIONS / {activePage?.sections.length ?? 0}</span></div>
        <div className="wb-sections">
          {activePage?.sections.map((section, index) => <div
            key={section.id}
            draggable
            onDragStart={() => setDragSectionId(section.id)}
            onDragOver={event => event.preventDefault()}
            onDrop={() => dropSection(section.id)}
            className={`wb-section-row ${section.id === selectedSectionId ? "active" : ""} ${section.visible ? "" : "is-hidden"}`}
            data-section-id={section.id}
            data-section-type={section.type}
          >
            <GripVertical size={13} className="wb-grip" />
            <button type="button" className="wb-section-main" onClick={() => { setSelectedSectionId(section.id); setTab("sections"); }}>
              <strong>{section.content.title || section.type}</strong><small>{section.type} · {section.variant}</small>
            </button>
            <div className="wb-section-actions">
              <button type="button" onClick={() => moveSection(section.id, -1)} disabled={index === 0} aria-label="Move section up"><ArrowUp size={13} /></button>
              <button type="button" onClick={() => moveSection(section.id, 1)} disabled={index === activePage.sections.length - 1} aria-label="Move section down"><ArrowDown size={13} /></button>
              <button type="button" onClick={() => updateSection(section.id, { visible: !section.visible })} aria-label={section.visible ? "Hide section" : "Show section"}>{section.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button>
              <button type="button" onClick={() => duplicateSection(section)} aria-label="Duplicate section"><Copy size={13} /></button>
              <button type="button" onClick={() => removeSection(section.id)} aria-label="Delete section"><Trash2 size={13} /></button>
            </div>
          </div>)}
          {!activePage?.sections.length && <div className="wb-empty-inline"><Layers3 size={18} /><span>No sections yet. Add one from the library.</span></div>}
        </div>
        <div className="wb-library">
          <span>SECTION LIBRARY</span>
          <div>{library.map(item => <button type="button" key={`${item.type}-${item.label}`} onClick={() => addSection(item)} title={item.description}><Plus size={12} /><span><strong>{item.label}</strong><small>{item.description}</small></span></button>)}</div>
        </div>
      </aside>

      <main className="wb-canvas">
        <div className="wb-canvas-bar">
          <div className="wb-tabs">
            {(["sections", "design", "seo", "domain", "revisions", "ai"] as const).map(item => <button type="button" key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>
              {item === "sections" ? <Layers3 size={14} /> : item === "design" ? <Palette size={14} /> : item === "seo" ? <Globe2 size={14} /> : item === "domain" ? <Settings2 size={14} /> : item === "revisions" ? <RotateCcw size={14} /> : <WandSparkles size={14} />}
              {item === "ai" ? "AI studio" : item.charAt(0).toUpperCase() + item.slice(1)}
            </button>)}
          </div>
          <div className="wb-page-meta"><span>{activePage?.title}</span><small>/{activePage?.slug}</small></div>
        </div>
        <div className={`wb-preview-frame device-${device}`}>
          {previewPath && <div className="wb-preview-link"><span>Preview: <a href={previewPath} target="_blank" rel="noreferrer">{previewPath}</a></span><button type="button" onClick={() => setPreviewPath("")} aria-label="Clear preview link"><X size={13} /></button></div>}
          <div className="wb-preview-viewport" onClick={() => setSelectedSectionId(null)}>
            {activePage && <StorefrontPageRenderer
              template={template}
              config={doc.config}
              pages={doc.pages}
              page={activePage}
              business={{ ...state!.business, slug: state!.business.slug }}
              products={state?.products ?? []}
              device={device}
              mode="preview"
              onNavigate={slug => { const target = doc.pages.find(page => page.slug === slug) ?? doc.pages.find(page => page.isHome); if (target) setActiveSlug(target.slug); setSelectedSectionId(null); }}
              onSectionClick={sectionId => setSelectedSectionId(sectionId)}
              onInlineEdit={updateSectionContentById}
              selectedSectionId={selectedSectionId}
              submitEnquiry={async payload => {
                setEnquiryMessage("");
                if (!state?.business?.slug) return;
                try {
                  await enquiryMutation.mutateAsync({ slug: state.business.slug, ...payload, message: payload.message });
                  setEnquiryMessage("Thanks — the business will get back to you.");
                } catch (caught) {
                  setEnquiryMessage(caught instanceof Error ? caught.message : "The enquiry could not be sent.");
                }
              }}
              enquiryPending={enquiryMutation.isPending}
              enquiryMessage={enquiryMessage}
            />}
          </div>
        </div>
      </main>

      <aside className="wb-right">
        {tab === "sections" && (selectedSection ? <SectionInspector
          section={selectedSection}
          page={activePage!}
          businessId={state?.business.id}
          onUpdate={patch => updateSection(selectedSection.id, patch)}
          onContent={patch => updateSectionContent(selectedSection.id, patch)}
          onPage={patch => updatePage(activePage!.slug, patch)}
          onClose={() => setSelectedSectionId(null)}
          onAi={() => setTab("ai")}
        /> : <PageInspector
          page={activePage!}
          pages={doc.pages}
          onPage={patch => updatePage(activePage!.slug, patch)}
          onMakeHome={() => makeHome(activePage!)}
          onRemove={() => removePage(activePage!)}
          onAddSection={() => setTab("sections")}
        />)}

        {tab === "design" && <div className="wb-inspector">
          <div className="wb-inspector-head"><div><span>DESIGN SYSTEM</span><h2>Global styling</h2></div><Palette size={17} /></div>
          <div className="wb-group"><span>THEME PRESETS</span>
            <div className="wb-theme-presets">{THEME_PRESETS.map(preset => <button type="button" key={preset.name} onClick={() => updateTheme(preset.theme)}>
              <span className="wb-theme-swatch" style={{ background: preset.theme.paperColor, borderColor: preset.theme.accentColor }}>
                <i style={{ background: preset.theme.inkColor }} /><i style={{ background: preset.theme.accentColor }} /><i style={{ background: preset.theme.softColor }} />
              </span>
              <strong>{preset.name}</strong>
            </button>)}</div>
          </div>
          <div className="wb-group"><span>COLOUR</span>
            <div className="wb-color-grid">
              {(["paperColor", "inkColor", "softColor", "accentColor", "primaryColor"] as const).map(key => <label key={key}>{key.replace("Color", "")}<input type="color" value={(doc.config.theme as StorefrontTheme)[key]} onChange={event => updateTheme({ [key]: event.target.value })} /></label>)}
            </div>
          </div>
          <div className="wb-group"><span>TYPOGRAPHY</span>
            <div className="wb-grid-2">
              <label>Body font<select value={(doc.config.theme as StorefrontTheme).fontFamily} onChange={event => updateTheme({ fontFamily: event.target.value as StorefrontTheme["fontFamily"] })}><option value="sans">Manrope sans</option><option value="serif">Editorial serif</option><option value="display">Display sans</option></select></label>
              <label>Heading font<select value={(doc.config.theme as StorefrontTheme).headingFont} onChange={event => updateTheme({ headingFont: event.target.value as StorefrontTheme["headingFont"] })}><option value="serif">Serif display</option><option value="sans">Modern sans</option><option value="display">Bold display</option></select></label>
              <label>Base size<input type="number" min={14} max={22} value={(doc.config.theme as StorefrontTheme).baseFontSize} onChange={event => updateTheme({ baseFontSize: Number(event.target.value) })} /></label>
              <label>Heading scale<input type="number" step={0.05} min={0.9} max={1.5} value={(doc.config.theme as StorefrontTheme).headingScale} onChange={event => updateTheme({ headingScale: Number(event.target.value) })} /></label>
            </div>
          </div>
          <div className="wb-group"><span>LAYOUT & SHAPE</span>
            <div className="wb-grid-2">
              <label>Radius<input type="number" min={0} max={32} value={(doc.config.theme as StorefrontTheme).radius} onChange={event => updateTheme({ radius: Number(event.target.value) })} /></label>
              <label>Container width<input type="number" min={960} max={1440} step={20} value={(doc.config.theme as StorefrontTheme).containerWidth} onChange={event => updateTheme({ containerWidth: Number(event.target.value) })} /></label>
              <label>Button style<select value={(doc.config.theme as StorefrontTheme).buttonStyle} onChange={event => updateTheme({ buttonStyle: event.target.value as StorefrontTheme["buttonStyle"] })}><option value="solid">Solid</option><option value="outline">Outline</option><option value="pill">Pill</option><option value="sharp">Sharp</option></select></label>
              <label>Section spacing<input type="number" min={0} max={3} value={(doc.config.theme as StorefrontTheme).sectionSpacing} onChange={event => updateTheme({ sectionSpacing: Number(event.target.value) })} /></label>
            </div>
          </div>
          <div className="wb-group"><span>CUSTOM CSS</span>
            {state?.plan?.customCss ? <>
              <textarea rows={6} value={(doc.config.theme as StorefrontTheme).customCss ?? ""} onChange={event => updateTheme({ customCss: event.target.value })} placeholder=".sf-hero-copy h1 { letter-spacing: -0.04em; }" spellCheck={false} />
              <p className="wb-hint">Applied to the published website. Imports and unsafe protocols are removed.</p>
            </> : <p className="wb-hint">Custom CSS is available on the Pro and Business plans.</p>}
          </div>
          <div className="wb-group"><span>HEADER</span>
            <div className="wb-grid-2">
              <label>Style<select value={doc.config.header!.style} onChange={event => updateHeader({ style: event.target.value as NonNullable<StorefrontConfig["header"]>["style"] })}><option value="minimal">Minimal</option><option value="centered">Centered</option><option value="split">Split</option><option value="utility">Utility bar</option><option value="overlay">Overlay</option></select></label>
              <label>CTA label<input value={doc.config.header!.ctaLabel} onChange={event => updateHeader({ ctaLabel: event.target.value })} /></label>
            </div>
            <ImageField label="Logo" value={doc.config.header!.logoUrl} onChange={logoUrl => updateHeader({ logoUrl })} businessId={state?.business.id} purpose="logo" />
            <label>Logo text<input value={doc.config.header!.logoText} onChange={event => updateHeader({ logoText: event.target.value })} /></label>
            <label>Announcement<input value={doc.config.header!.announcement} onChange={event => updateHeader({ announcement: event.target.value })} /></label>
            <label>Announcement link<input value={doc.config.header!.announcementHref} onChange={event => updateHeader({ announcementHref: event.target.value })} placeholder="/shop" /></label>
            <div className="wb-checks">
              <label><input type="checkbox" checked={doc.config.header!.showAnnouncement} onChange={event => updateHeader({ showAnnouncement: event.target.checked })} /> Show announcement</label>
              <label><input type="checkbox" checked={doc.config.header!.sticky} onChange={event => updateHeader({ sticky: event.target.checked })} /> Sticky header</label>
              <label><input type="checkbox" checked={doc.config.header!.showSearch} onChange={event => updateHeader({ showSearch: event.target.checked })} /> Show search</label>
            </div>
          </div>
          <div className="wb-group"><span>HERO IMAGE</span>
            <ImageField label="Default hero image" value={doc.config.heroImageUrl} onChange={heroImageUrl => update({ ...doc, config: { ...doc.config, heroImageUrl } })} businessId={state?.business.id} purpose="hero" />
            <p className="wb-hint">Used when a section does not have its own image.</p>
          </div>
          <div className="wb-group"><span>FOOTER</span>
            <label>Style<select value={doc.config.footer!.style} onChange={event => updateFooter({ style: event.target.value as NonNullable<StorefrontConfig["footer"]>["style"] })}><option value="editorial">Editorial</option><option value="columns">Columns</option><option value="compact">Compact</option><option value="statement">Statement</option></select></label>
            <label>Footer note<textarea rows={2} value={doc.config.footer!.note} onChange={event => updateFooter({ note: event.target.value })} /></label>
          </div>
        </div>}

        {tab === "seo" && <div className="wb-inspector">
          <div className="wb-inspector-head"><div><span>DISCOVERY</span><h2>SEO & sharing</h2></div><Globe2 size={17} /></div>
          <label>Site title<input value={doc.config.seo!.title} onChange={event => updateSeo({ title: event.target.value })} /></label>
          <label>Meta description<textarea rows={3} value={doc.config.seo!.description} onChange={event => updateSeo({ description: event.target.value })} /></label>
          <ImageField label="Open Graph image" value={doc.config.seo!.ogImage} onChange={ogImage => updateSeo({ ogImage })} businessId={state?.business.id} purpose="website" />
          <ImageField label="Favicon" value={doc.config.seo!.favicon} onChange={favicon => updateSeo({ favicon })} businessId={state?.business.id} purpose="logo" />
          <label>Robots<select value={doc.config.seo!.robots} onChange={event => updateSeo({ robots: event.target.value })}><option value="index,follow">Index and follow</option><option value="noindex,follow">No index, follow</option><option value="noindex,nofollow">No index, no follow</option></select></label>
          <label>Canonical URL<input value={doc.config.seo!.canonical} onChange={event => updateSeo({ canonical: event.target.value })} placeholder="https://…" /></label>
          <div className="wb-checks">
            <label><input type="checkbox" checked={doc.config.seo!.sitemapEnabled} onChange={event => updateSeo({ sitemapEnabled: event.target.checked })} /> Generate sitemap</label>
            <label><input type="checkbox" checked={doc.config.seo!.structuredData} onChange={event => updateSeo({ structuredData: event.target.checked })} /> Add structured data</label>
          </div>
          <div className="wb-group"><span>ANALYTICS</span>
            <label>Provider<select value={doc.config.seo!.analyticsProvider} onChange={event => updateSeo({ analyticsProvider: event.target.value as "none" | "plausible" | "ga4" })}><option value="none">None</option><option value="plausible">Plausible</option><option value="ga4">Google Analytics 4</option></select></label>
            <label>Site ID / domain<input value={doc.config.seo!.analyticsId} onChange={event => updateSeo({ analyticsId: event.target.value })} placeholder="e.g. yoursite.com or G-XXXXXXX" /></label>
          </div>
          <div className="wb-group"><span>404 PAGE</span>
            <label>Title<input value={doc.config.seo!.notFoundTitle} onChange={event => updateSeo({ notFoundTitle: event.target.value })} /></label>
            <label>Message<textarea rows={2} value={doc.config.seo!.notFoundBody} onChange={event => updateSeo({ notFoundBody: event.target.value })} /></label>
          </div>
          <div className="wb-seo-preview"><span>{doc.config.seo!.title || state?.business?.name}</span><small>{doc.config.seo!.description || "Add a description for search results."}</small><em>naijashop.store/{state?.business?.slug}</em></div>
        </div>}

        {tab === "domain" && <div className="wb-inspector">
          <div className="wb-inspector-head"><div><span>CONNECTION</span><h2>Domains</h2></div><Globe2 size={17} /></div>
          <div className="wb-domain-note"><strong>Free subdomain</strong><p>Your site is always available at /store/{state?.business?.slug} on this deployment.</p></div>
          <label>Custom subdomain<input value={doc.config.domain!.subdomain} onChange={event => update({ ...doc, config: { ...doc.config, domain: { ...doc.config.domain!, subdomain: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") } } })} placeholder="your-brand" /><small className="wb-hint">your-brand.naijashop.store</small></label>
          <label>Custom domain<input value={doc.config.domain!.customDomain} onChange={event => update({ ...doc, config: { ...doc.config, domain: { ...doc.config.domain!, customDomain: event.target.value.toLowerCase().replace(/[^a-z0-9.-]/g, "") } } })} placeholder="shop.yourbusiness.com" /><small className="wb-hint">{state?.plan?.customDomain ? "Included in your plan." : "Requires the Growth plan or above."}</small></label>
          <div className="wb-domain-actions"><button type="button" className="wb-secondary" onClick={saveDomainSettings} disabled={saveDomain.isPending}>Save domain</button><button type="button" className="wb-primary" onClick={checkDomain} disabled={verifyDomain.isPending || !doc.config.domain!.customDomain}>{verifyDomain.isPending ? "Checking…" : "Verify domain"}</button></div>
          {doc.config.domain!.customDomain && <div className="wb-dns">
            <strong>DNS verification</strong>
            <p>Add a TXT record for <code>_naijashop-verification.{doc.config.domain!.customDomain}</code> with this value:</p>
            <code>{doc.config.domain!.verificationToken || domain?.verificationToken || "Save the domain to generate a token."}</code>
            <p>Or point a CNAME for <code>{doc.config.domain!.customDomain}</code> to <code>naijashop.store</code>.</p>
            {domain?.status && <span className={`wb-domain-status status-${domain.status}`}>{domain.status}</span>}
          </div>}
          {domain?.customDomain && <button type="button" className="wb-danger" onClick={async () => { if (!businessId) return; await removeDomain.mutateAsync({ businessId }); await utils.websiteBuilder.state.invalidate({ businessId }); setNotice("Domain removed."); }}>Remove connected domain</button>}
        </div>}

        {tab === "revisions" && <div className="wb-inspector">
          <div className="wb-inspector-head"><div><span>HISTORY</span><h2>Published revisions</h2></div><RotateCcw size={17} /></div>
          <p className="wb-hint">Every publish creates a recoverable revision. Restoring one republishes that version.</p>
          <div className="wb-revisions">
            {(revisionsQuery.data ?? []).map(revision => <div key={revision.id} className="wb-revision">
              <div><strong>Revision {revision.revision}</strong><small>{new Date(revision.createdAt).toLocaleString("en-NG")} · {revision.pageCount} pages</small></div>
              <button type="button" className="wb-secondary" onClick={() => restore(revision.id)} disabled={restoreRevision.isPending}>Restore</button>
            </div>)}
            {!revisionsQuery.data?.length && <div className="wb-empty-inline"><RotateCcw size={18} /><span>No published revisions yet.</span></div>}
          </div>
        </div>}

        {tab === "ai" && <div className="wb-inspector">
          <div className="wb-inspector-head"><div><span>NAIJA AI</span><h2>Website assistant</h2></div><WandSparkles size={17} /></div>
          <p className="wb-hint">Describe the change you want. AI returns a structured proposal. Nothing is applied until you approve it.</p>
          <label>What should change?<textarea rows={5} value={aiPrompt} onChange={event => setAiPrompt(event.target.value)} placeholder="Make the homepage feel more premium and editorial. Keep the existing products and contact details." /></label>
          <label>Scope<select value={aiScope} onChange={event => setAiScope(event.target.value as typeof aiScope)}><option value="site">Whole website</option><option value="page">Current page</option><option value="section">Selected section</option></select></label>
          <button type="button" className="wb-primary wb-full" onClick={generateProposal} disabled={generate.isPending || !aiPrompt.trim()}>{generate.isPending ? "Thinking…" : "Generate proposal"} <Sparkles size={15} /></button>
          {proposal && <div className="wb-proposal">
            <div className="wb-proposal-head"><span>{proposal.provider === "ai" ? "AI PROPOSAL" : "RULES PROPOSAL"}</span><button type="button" onClick={() => setProposal(null)} aria-label="Dismiss"><X size={14} /></button></div>
            <p>{proposal.summary}</p>
            <ul>{proposal.pages.map(page => <li key={page.slug}><strong>{page.title}</strong><span>{page.sections.length} sections · /{page.slug}</span></li>)}</ul>
            <div className="wb-proposal-actions"><button type="button" className="wb-secondary" onClick={() => setProposal(null)}>Not this one</button><button type="button" className="wb-primary" onClick={applyAiProposal} disabled={applyProposal.isPending}>{applyProposal.isPending ? "Applying…" : "Apply to draft"} <Check size={14} /></button></div>
          </div>}
          <div className="wb-ai-usage"><strong>AI usage</strong><span>{state?.usage?.aiTokensLast30Days?.toLocaleString("en-NG") ?? 0} / {state?.plan?.aiMonthlyTokenLimit?.toLocaleString("en-NG") ?? 0} tokens in the last 30 days</span></div>
        </div>}
      </aside>
    </div>
    {publishOpen && <div className="wb-modal-scrim" role="presentation" onClick={() => setPublishOpen(false)}>
      <div className="wb-modal" role="dialog" aria-modal="true" aria-labelledby="wb-publish-title" onClick={event => event.stopPropagation()}>
        <div className="wb-modal-head"><span>PUBLISH REVIEW</span><button type="button" onClick={() => setPublishOpen(false)} aria-label="Close publish review"><X size={16} /></button></div>
        <h2 id="wb-publish-title">Publish this website?</h2>
        <p>Your published website is the customer-facing version. Draft edits stay private until the next publish.</p>
        <div className="wb-modal-pages">
          {doc.pages.filter(page => page.visible).map(page => <div key={page.slug}><strong>{page.title}</strong><span>/{page.isHome ? "" : page.slug} · {page.sections.filter(section => section.visible).length} sections</span></div>)}
        </div>
        {!doc.pages.some(page => page.visible) && <p className="wb-modal-warning">Every page is hidden. Publish at least one visible page.</p>}
        <div className="wb-modal-actions"><button type="button" className="wb-secondary" onClick={() => setPublishOpen(false)}>Keep editing</button><button type="button" className="wb-primary" onClick={() => { setPublishOpen(false); save(true); }} disabled={publishSite.isPending || !doc.pages.some(page => page.visible)}>{publishSite.isPending ? "Publishing…" : "Publish now"} <Globe2 size={14} /></button></div>
      </div>
    </div>}
  </div>;
}

function PageInspector({ page, pages, onPage, onMakeHome, onRemove, onAddSection }: {
  page: StorefrontPageRecord;
  pages: StorefrontPageRecord[];
  onPage: (patch: Partial<StorefrontPageRecord>) => void;
  onMakeHome: () => void;
  onRemove: () => void;
  onAddSection: () => void;
}) {
  return <div className="wb-inspector">
    <div className="wb-inspector-head"><div><span>PAGE SETTINGS</span><h2>{page.title}</h2></div><Settings2 size={17} /></div>
    <label>Page title<input value={page.title} onChange={event => onPage({ title: event.target.value })} /></label>
    <label>Navigation label<input value={page.navLabel} onChange={event => onPage({ navLabel: event.target.value })} /></label>
    <label>URL slug<input value={page.slug} onChange={event => onPage({ slug: slugifyPage(event.target.value) })} disabled={page.isHome} /><small className="wb-hint">/{page.slug}</small></label>
    <label>Page type<select value={page.kind} onChange={event => onPage({ kind: event.target.value as PageKind })}>{PAGE_KINDS.map(kind => <option key={kind.value} value={kind.value}>{kind.label}</option>)}</select></label>
    <label>SEO title<input value={page.seoTitle} onChange={event => onPage({ seoTitle: event.target.value })} /></label>
    <label>SEO description<textarea rows={3} value={page.seoDescription} onChange={event => onPage({ seoDescription: event.target.value })} /></label>
    <div className="wb-checks"><label><input type="checkbox" checked={page.visible} onChange={event => onPage({ visible: event.target.checked })} /> Show in navigation</label></div>
    <div className="wb-inspector-actions">
      {!page.isHome && <button type="button" className="wb-secondary" onClick={onMakeHome}>Make home page</button>}
      {!page.isHome && <button type="button" className="wb-danger" onClick={onRemove}>Delete page</button>}
    </div>
    <div className="wb-page-list-note">{pages.length} pages · select a section in the canvas or list to edit its content.</div>
    <button type="button" className="wb-secondary wb-full" onClick={onAddSection}><Plus size={14} /> Browse section library</button>
  </div>;
}

function SectionInspector({ section, page, businessId, onUpdate, onContent, onPage, onClose, onAi }: {
  section: StorefrontSection;
  page: StorefrontPageRecord;
  businessId: number | undefined;
  onUpdate: (patch: Partial<StorefrontSection>) => void;
  onContent: (patch: Partial<StorefrontSectionContent>) => void;
  onPage: (patch: Partial<StorefrontPageRecord>) => void;
  onClose: () => void;
  onAi: () => void;
}) {
  const content = section.content;
  const items = content.items ?? [];
  const stats = content.stats ?? [];
  const images = content.images ?? [];
  const setItems = (next: typeof items) => onContent({ items: next });
  const setStats = (next: typeof stats) => onContent({ stats: next });

  return <div className="wb-inspector">
    <div className="wb-inspector-head"><div><span>SECTION / {section.type.toUpperCase()}</span><h2>{content.title || section.type}</h2></div><button type="button" onClick={onClose} aria-label="Close inspector"><X size={16} /></button></div>
    <div className="wb-group"><span>CONTENT</span>
      <label>Eyebrow<input value={content.eyebrow ?? ""} onChange={event => onContent({ eyebrow: event.target.value })} /></label>
      <label>Title<input value={content.title ?? ""} onChange={event => onContent({ title: event.target.value })} /></label>
      <label>Subtitle<input value={content.subtitle ?? ""} onChange={event => onContent({ subtitle: event.target.value })} /></label>
      <label>Body<textarea rows={4} value={content.body ?? ""} onChange={event => onContent({ body: event.target.value })} /></label>
      <div className="wb-grid-2">
        <label>Button label<input value={content.ctaLabel ?? ""} onChange={event => onContent({ ctaLabel: event.target.value })} /></label>
        <label>Button link<input value={content.ctaHref ?? ""} onChange={event => onContent({ ctaHref: event.target.value })} placeholder="/contact" /></label>
        <label>Second button<input value={content.secondaryCtaLabel ?? ""} onChange={event => onContent({ secondaryCtaLabel: event.target.value })} /></label>
        <label>Second link<input value={content.secondaryCtaHref ?? ""} onChange={event => onContent({ secondaryCtaHref: event.target.value })} placeholder="/about" /></label>
      </div>
      <div className="wb-grid-2">
        <label>Align<select value={content.align ?? "left"} onChange={event => onContent({ align: event.target.value as "left" | "center" })}><option value="left">Left</option><option value="center">Center</option></select></label>
        <label>Columns<select value={content.columns ?? 3} onChange={event => onContent({ columns: Number(event.target.value) as 2 | 3 | 4 })}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></label>
      </div>
      {(section.type === "contact" || section.type === "map") && <div className="wb-grid-2">
        <label>Phone<input value={content.phone ?? ""} onChange={event => onContent({ phone: event.target.value })} /></label>
        <label>Email<input value={content.email ?? ""} onChange={event => onContent({ email: event.target.value })} /></label>
        <label>Address<input value={content.address ?? ""} onChange={event => onContent({ address: event.target.value })} /></label>
        <label>Map query<input value={content.mapQuery ?? ""} onChange={event => onContent({ mapQuery: event.target.value })} /></label>
      </div>}
      {section.type === "productGrid" && <div className="wb-grid-2">
        <label>Source<select value={content.source ?? "featured"} onChange={event => onContent({ source: event.target.value as "featured" | "category" | "all" })}><option value="featured">Featured</option><option value="all">All products</option><option value="category">One category</option></select></label>
        <label>Limit<input type="number" min={1} max={24} value={content.limit ?? 6} onChange={event => onContent({ limit: Number(event.target.value) })} /></label>
        <label>Category<input value={content.category ?? ""} onChange={event => onContent({ category: event.target.value })} /></label>
      </div>}
    </div>

    <div className="wb-group"><span>IMAGES</span>
      <label>Image URLs, one per line<textarea rows={3} value={images.join("\n")} onChange={event => onContent({ images: event.target.value.split("\n").map(value => value.trim()).filter(Boolean) })} placeholder="https://…" /></label>
      <ImageField label="Background image" value={section.backgroundImage} onChange={backgroundImage => onUpdate({ backgroundImage })} businessId={businessId} purpose="website" />
      <ImageAppendButton label="Upload section image" businessId={businessId} purpose="website" onUploaded={url => onContent({ images: [...images, url] })} />
    </div>

    <div className="wb-group"><span>STYLE</span>
      <div className="wb-grid-2">
        <label>Background<select value={section.background} onChange={event => onUpdate({ background: event.target.value as StorefrontSection["background"] })}><option value="paper">Paper</option><option value="soft">Soft</option><option value="ink">Ink</option><option value="accent">Accent</option><option value="image">Image</option></select></label>
        <label>Spacing<select value={section.spacing} onChange={event => onUpdate({ spacing: event.target.value as StorefrontSection["spacing"] })}><option value="compact">Compact</option><option value="normal">Normal</option><option value="airy">Airy</option></select></label>
        <label>Variant<input value={section.variant} onChange={event => onUpdate({ variant: event.target.value })} /></label>
        <label className="wb-check"><input type="checkbox" checked={section.visible} onChange={event => onUpdate({ visible: event.target.checked })} /> Visible</label>
        <label className="wb-check"><input type="checkbox" checked={section.hideOnDesktop} onChange={event => onUpdate({ hideOnDesktop: event.target.checked })} /> Hide on desktop</label>
        <label className="wb-check"><input type="checkbox" checked={section.hideOnMobile} onChange={event => onUpdate({ hideOnMobile: event.target.checked })} /> Hide on mobile</label>
      </div>
    </div>

    {(items.length > 0 || ["services", "pricing", "menu", "properties", "portfolio", "team", "faq", "trust", "delivery", "categoryGrid", "testimonials", "logoStrip"].includes(section.type)) && <div className="wb-group"><span>ITEMS / {items.length}</span>
      <div className="wb-items">{items.map((item, index) => <div className="wb-item" key={index}>
        <div className="wb-item-head"><strong>{item.title || `Item ${index + 1}`}</strong><button type="button" onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove item"><Trash2 size={12} /></button></div>
        <label>Title<input value={item.title} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, title: event.target.value } : entry))} /></label>
        <div className="wb-grid-2"><label>Subtitle<input value={item.subtitle ?? ""} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, subtitle: event.target.value } : entry))} /></label><label>Price<input value={item.price ?? ""} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, price: event.target.value } : entry))} /></label></div>
        <label>Body<textarea rows={2} value={item.body ?? ""} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, body: event.target.value } : entry))} /></label>
        <div className="wb-grid-2"><label>Meta<input value={item.meta ?? ""} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, meta: event.target.value } : entry))} /></label><label>Image<input value={item.image ?? ""} onChange={event => setItems(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, image: event.target.value } : entry))} /></label></div>
      </div>)}</div>
      <button type="button" className="wb-secondary wb-full" onClick={() => setItems([...items, { title: "New item" }])}><Plus size={13} /> Add item</button>
    </div>}

    {(stats.length > 0 || ["stats", "reviews"].includes(section.type)) && <div className="wb-group"><span>STATS</span>
      <div className="wb-items">{stats.map((stat, index) => <div className="wb-stat-row" key={index}>
        <input value={stat.value} onChange={event => setStats(stats.map((entry, statIndex) => statIndex === index ? { ...entry, value: event.target.value } : entry))} aria-label="Stat value" />
        <input value={stat.label} onChange={event => setStats(stats.map((entry, statIndex) => statIndex === index ? { ...entry, label: event.target.value } : entry))} aria-label="Stat label" />
        <button type="button" onClick={() => setStats(stats.filter((_, statIndex) => statIndex !== index))} aria-label="Remove stat"><Trash2 size={12} /></button>
      </div>)}</div>
      <button type="button" className="wb-secondary wb-full" onClick={() => setStats([...stats, { value: "100+", label: "Customers" }])}><Plus size={13} /> Add stat</button>
    </div>}

    <div className="wb-group"><span>PAGE</span>
      <label>Page title<input value={page.title} onChange={event => onPage({ title: event.target.value })} /></label>
    </div>
    <button type="button" className="wb-ai-button" onClick={onAi}><WandSparkles size={15} /> Rewrite this section with AI</button>
  </div>;
}
