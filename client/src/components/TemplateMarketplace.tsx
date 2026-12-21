import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useLocation } from "wouter";
import { getIndustryAccent } from "../../../shared/templateArtDirection";
import { getIndustryArtDirection, resolveIndustryDesign, sectionNamesForDesign } from "../../../shared/industryArtDirection";
import { TEMPLATE_IMAGE_SETS } from "../../../shared/templateImagery";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, Heart, LayoutGrid, Monitor, Package, Phone, Search, ShoppingBag, SlidersHorizontal, Sparkles, Tablet, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useActiveBusiness } from "@/lib/activeBusiness";
import { formatNaira, readFavourites, saveFavourites, saveIndustry } from "@/lib/demoData";
import {
  previewConfigForTemplate,
  sampleContentForTemplate,
  supportedPagesForComposition,
} from "../../../shared/templateMetadata";

import { TemplateSiteRenderer } from "./template/TemplateSiteRenderer";
import type { DesignConfig, MarketplaceTemplate } from "./template/types";
export { TemplateSiteRenderer };
export type { MarketplaceTemplate };

const designStyles = ["Minimalist","Luxury","Editorial","Modern","Corporate","Creative","Bold","Colourful","Dark","Clean","Traditional","African-inspired","Professional","Playful"];
const designLayouts = ["Catalogue-first","Image-led","Editorial","Grid-based","Single-page","Multi-page","Booking-focused","Service-focused","Product-focused","Content-focused"];
const groups = ["Commerce","Food & hospitality","Services","Property & mobility","Creative & professional"];
const designDirectionOptions: Array<{key:string;label:string;composition:DesignConfig["composition"];style:string;layout:string}> = [
  {key:"custom-concept",label:"Custom concept",composition:"editorial",style:"Custom design",layout:"Custom composition"},
  {key:"editorial-luxe",label:"Editorial Atelier",composition:"editorial",style:"Luxury",layout:"Editorial"},
  {key:"catalogue-first",label:"Catalogue Index",composition:"catalogue",style:"Clean",layout:"Catalogue-first"},
  {key:"street-culture",label:"Bento Drop",composition:"bento",style:"Bold",layout:"Image-led"},
  {key:"minimal-boutique",label:"Quiet Minimal",composition:"minimal",style:"Minimalist",layout:"Grid-based"},
  {key:"lookbook",label:"Lookbook Rail",composition:"lookbook",style:"Editorial",layout:"Editorial"},
  {key:"booking-studio",label:"Booking Suite",composition:"booking",style:"Professional",layout:"Booking-focused"},
  {key:"portfolio-masonry",label:"Masonry Studio",composition:"portfolio",style:"Creative",layout:"Content-focused"},
  {key:"local-trust",label:"Neighbourhood",composition:"local",style:"Traditional",layout:"Single-page"},
  {key:"b2b-trade",label:"Trade Specification",composition:"trade",style:"Corporate",layout:"Product-focused"},
  {key:"structured-listings",label:"Listing Search",composition:"listing",style:"Modern",layout:"Multi-page"},
  {key:"alt-category-index",label:"Category Index",composition:"catalogue",style:"Clean",layout:"Catalogue-first"},
  {key:"alt-drop-campaign",label:"Cinematic Campaign",composition:"bento",style:"Colourful",layout:"Image-led"},
  {key:"alt-quick-order",label:"Quick Order Desk",composition:"trade",style:"Modern",layout:"Product-focused"},
  {key:"alt-service-menu",label:"Service Menu",composition:"booking",style:"Minimalist",layout:"Service-focused"},
  {key:"alt-team-practice",label:"Team Practice",composition:"portfolio",style:"Professional",layout:"Content-focused"},
  {key:"alt-property-finder",label:"Property Finder",composition:"listing",style:"Modern",layout:"Multi-page"},
  {key:"alt-availability",label:"Availability Board",composition:"booking",style:"Playful",layout:"Booking-focused"},
  {key:"alt-wholesale-quote",label:"Wholesale Quote",composition:"trade",style:"Corporate",layout:"Product-focused"},
  {key:"alt-case-study",label:"Case Study Journal",composition:"portfolio",style:"Editorial",layout:"Content-focused"},
  {key:"alt-local-guide",label:"Local Guide",composition:"local",style:"African-inspired",layout:"Single-page"},
];
const sampleProducts = ["The Signature Edit","Everyday Essential","The Weekend Selection"];
const defaultDesign: DesignConfig = {
  composition:"editorial",hero:"image",font:"serif",density:"airy",
  palette:["#211F1B","#E8DFD2","#A88A6A","#FAF7F1"],
  sections:["Campaign cover","Featured selection","Our story","Customer notes"],
  navigation:"minimal top navigation",cardStyle:"editorial cards",industryName:"Business",industryGroup:"Commerce",modules:["Products"]
};
function TemplatePreviewModal({ template, onClose, onSelect }: { template: MarketplaceTemplate; onClose: () => void; onSelect: () => void }) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [activePage, setActivePage] = useState("Home");
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pages = template.supportedPages?.length ? template.supportedPages : supportedPagesForComposition(template.designConfig.composition);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
  const navigate = (page: string) => {
    setActivePage(page);
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (page === "Home") { viewport.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const selector = page === "Contact" ? "#preview-contact" : page === "About" ? "#preview-story" : "#preview-collections";
    const target = viewport.querySelector(selector) || viewport.querySelector("#preview-industry-experience");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="ns-preview-overlay" role="dialog" aria-modal="true" aria-label={`${template.name} preview`} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={`ns-preview-dialog${fullscreen ? " preview-fullscreen" : ""}`} data-testid="template-preview">
        <header className="ns-preview-dialog-head">
          <button onClick={onClose}><ArrowLeft size={15} /> Back to marketplace</button>
          <div><strong>{template.name}</strong><span>{template.industryName} · Version {template.version}</span></div>
          <div className="ns-preview-head-actions">
            <button aria-label={fullscreen ? "Exit fullscreen preview" : "Fullscreen preview"} onClick={() => setFullscreen(value => !value)}><Eye size={17} /></button>
            <button aria-label="Close preview" onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        <div className="ns-preview-dialog-body">
          <aside className="ns-preview-details">
            <span className="ns-site-kicker">ACTUAL TEMPLATE PREVIEW</span>
            <h2>{template.name}</h2>
            <p>{template.description}</p>
            <dl>
              <div><dt>Design direction</dt><dd>{template.style}</dd></div>
              <div><dt>Layout</dt><dd>{template.layout}</dd></div>
              <div><dt>Access</dt><dd>{template.access}{template.access === "Premium" ? ` · requires ${template.minPlan}+` : " · available on every plan"}</dd></div>
              <div><dt>Version</dt><dd>{template.version}</dd></div>
            </dl>
            <span className="ns-site-kicker">SUPPORTED PAGES</span>
            <div className="ns-feature-list">{pages.map(page => <span key={page}>{page}</span>)}</div>
            <span className="ns-site-kicker">SUPPORTED FEATURES</span>
            <div className="ns-feature-list">{template.supportedFeatures.map(feature => <span key={feature}>{feature}</span>)}</div>
            <p className="ns-preview-truth"><Check size={14} /> This preview uses the same stored template configuration that the website builder receives.</p>
            <p className="ns-preview-demo-note">Demo preview — interactions use sample data and never collect a real payment.</p>
            <button className="ns-primary-button" onClick={onSelect}>Use this template <ArrowUpRight size={15} /></button>
            <button className="ns-preview-return" onClick={onClose}>Return to marketplace</button>
          </aside>
          <section className={`ns-preview-canvas preview-${device}`}>
            <div className="ns-preview-devicebar">
              <div>
                <button className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")} aria-label="Desktop preview"><Monitor size={16} /></button>
                <button className={device === "tablet" ? "active" : ""} onClick={() => setDevice("tablet")} aria-label="Tablet preview"><Tablet size={16} /></button>
                <button className={device === "mobile" ? "active" : ""} onClick={() => setDevice("mobile")} aria-label="390 by 844 mobile preview"><Phone size={16} /></button>
              </div>
              <div className="ns-preview-pages" aria-label="Preview website pages">
                {pages.map(page => <button key={page} className={activePage === page ? "active" : ""} aria-label={`Preview page ${page}`} onClick={() => navigate(page)}>{page}</button>)}
              </div>
              <span>{device === "mobile" ? "390 × 844" : device === "tablet" ? "768 × 1024" : "Desktop preview"}</span>
            </div>
            <div className="ns-preview-viewport" ref={viewportRef}>
              <TemplateSiteRenderer template={template} subcategories={template.industrySubcategories} device={device} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export function TemplateMarketplace() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const user = trpc.auth.me.useQuery();
  const industriesQuery = trpc.industryDirectory.list.useQuery();
  const directoryQuery = trpc.industryDirectory.directory.useQuery();
  const industryDiscoveryQuery = trpc.industryDirectory.discover.useQuery();
  const facetsQuery = trpc.templates.facets.useQuery();
  const { business: activeBusiness, isLoading: businessesLoading } = useActiveBusiness({ enabled: !!user.data });
  const favouritesQuery = trpc.templates.favourites.useQuery(undefined, { enabled: !!user.data });
  const initialIndustry = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("industry") : null;
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState(initialIndustry || "all");
  const [group, setGroup] = useState("all");
  const [businessType, setBusinessType] = useState("all");
  const [style, setStyle] = useState("all");
  const [layout, setLayout] = useState("all");
  const [feature, setFeature] = useState("all");
  const [access, setAccess] = useState<"all" | "Free" | "Premium">("all");
  const [sort, setSort] = useState<"featured" | "newest" | "name" | "popular" | "relevance">("featured");
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<MarketplaceTemplate | null>(null);
  const [pendingTemplate, setPendingTemplate] = useState<MarketplaceTemplate | null>(null);
  const [localFavourites, setLocalFavourites] = useState<string[]>(readFavourites());
  const [selectionError, setSelectionError] = useState("");
  const relatedIndustriesQuery = trpc.industryDirectory.related.useQuery({ slug: industry }, { enabled: industry !== "all" });
  const serverFavourites = favouritesQuery.data || [];
  const favourites = user.data ? serverFavourites : localFavourites;
  const listQuery = trpc.templates.list.useQuery({
    industryId: industry === "all" ? undefined : industry,
    businessType: businessType === "all" ? undefined : businessType,
    group: group === "all" ? undefined : group,
    style: style === "all" ? undefined : style,
    layout: layout === "all" ? undefined : layout,
    feature: feature === "all" ? undefined : feature,
    access: access === "all" ? undefined : access,
    templateIds: onlyFavourites ? favourites : undefined,
    search: search.trim() || undefined,
    sort,
    limit: 48,
    offset: page * 48,
  });
  const toggleFavourite = trpc.templates.toggleFavourite.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.templates.favourites.invalidate(),
        utils.templates.list.invalidate(),
        utils.industryDirectory.discover.invalidate(),
      ]);
    },
  });
  const selectTemplate = trpc.templates.select.useMutation({ onSuccess: () => setLocation("/merchant") });
  const templates = (listQuery.data?.items || []) as MarketplaceTemplate[];
  const total = listQuery.data?.total || 0;
  const industryRows = industriesQuery.data || [];
  const styleOptions = designStyles;
  const layoutOptions = designLayouts;
  const uniqueFeatures = facetsQuery.data?.features || [];
  const businessTypes = facetsQuery.data?.businessTypes || [];
  const catalogueTotal = facetsQuery.data?.totals?.templates ?? total;
  const industryTotal = facetsQuery.data?.totals?.industries ?? industryRows.length;
  const startIndustries = (industryDiscoveryQuery.data?.featured?.length
    ? industryDiscoveryQuery.data.featured
    : directoryQuery.data?.groups.flatMap(group => group.industries) || []
  ).slice(0, 8);
  const hasFilters = !!(search || industry !== "all" || businessType !== "all" || group !== "all" || style !== "all" || layout !== "all" || feature !== "all" || access !== "all" || onlyFavourites);
  const clearFilters = () => {
    setSearch(""); setIndustry("all"); setBusinessType("all"); setGroup("all");
    setStyle("all"); setLayout("all"); setFeature("all"); setAccess("all");
    setOnlyFavourites(false); setPage(0);
  };
  const changeFilter = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(0); };
  const onFavourite = (id: string) => {
    if (user.data) toggleFavourite.mutate({ templateId: id });
    else setLocalFavourites(current => {
      const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
      saveFavourites(next);
      return next;
    });
  };
  const applyTemplate = (template: MarketplaceTemplate, confirmReplace = false) => {
    const business = activeBusiness;
    if (!business) { setLocation("/onboarding"); return; }
    setSelectionError("");
    selectTemplate.mutate({ businessId: business.id, templateId: template.id, confirmReplace }, {
      onError: error => {
        if (error.data?.code === "PRECONDITION_FAILED" || error.message.includes("Confirm the replacement")) setPendingTemplate(template);
        else setSelectionError(error.message);
      },
    });
  };
  const useTemplate = (template: MarketplaceTemplate) => {
    setSelectionError("");
    saveIndustry(template.industrySlug);
    localStorage.setItem("naijashop-selected-template", template.id);
    if (user.isLoading) { setSelectionError("Checking your account…"); return; }
    if (!user.data) { setLocation("/register"); return; }
    if (businessesLoading) { setSelectionError("Checking your business workspace…"); return; }
    applyTemplate(template);
  };
  const industryChips = (rows: Array<{ id: string; name: string }>) => rows.map(row => (
    <button key={row.id} onClick={() => { setIndustry(row.id); setGroup("all"); setBusinessType("all"); setPage(0); }}>{row.name}</button>
  ));
  return (
    <div className="ns-marketplace-page">
      <header className="ns-marketplace-nav">
        <a href="/" className="ns-market-brand"><b>N</b><span>NaijaShop<small>commerce OS</small></span></a>
        <nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav>
        <div>
          <button onClick={() => setLocation(user.data ? "/merchant" : "/login")}>{user.data ? "Workspace" : "Log in"}</button>
          <button className="ns-primary-button" onClick={() => setLocation(user.data ? "/onboarding" : "/register")}>Start building <ArrowUpRight size={14} /></button>
        </div>
      </header>
      <main className="ns-marketplace-main">
        <section className="ns-marketplace-hero">
          <div>
            <span className="ns-site-kicker"><Sparkles size={13} /> NAIJASHOP TEMPLATE MARKETPLACE</span>
            <h1>A website that<br /><em>fits your business.</em></h1>
            <p>Browse {catalogueTotal.toLocaleString("en-NG")} published designs across {industryTotal} business industries. Every design carries its own layout, content rhythm and builder configuration.</p>
            <div className="ns-marketplace-proof">
              <span><Check size={13} /> {facetsQuery.data?.totals?.templates ? Math.round(catalogueTotal / Math.max(industryTotal, 1)) : 20} design directions per industry</span>
              <span><Check size={13} /> Desktop, tablet and 390 × 844 previews</span>
            </div>
          </div>
          <div className="ns-marketplace-stat">
            <strong>{catalogueTotal.toLocaleString("en-NG")}</strong>
            <span>published<br />starting points</span>
            <div className="ns-stat-dots"><i /><i /><i /><i /><i /></div>
          </div>
        </section>
        <section className="ns-industry-browse">
          <div><span className="ns-site-kicker">START WITH YOUR INDUSTRY</span><h2>Find your business category.</h2></div>
          <div className="ns-industry-chips">
            {industryChips(startIndustries)}
            <button onClick={() => { setIndustry("all"); setPage(0); }}>All industries <ArrowRight size={13} /></button>
          </div>
        </section>
        {(directoryQuery.data?.groups?.length ?? 0) > 0 && (
          <section className="ns-industry-browse">
            <div><span className="ns-site-kicker">INDUSTRY DIRECTORY</span><h2>Browse every business group.</h2></div>
            <div className="ns-industry-directory">
              {directoryQuery.data?.groups.map(groupRow => (
                <div className="ns-industry-group" key={groupRow.name}>
                  <strong>{groupRow.name} <span>{groupRow.industries.length}</span></strong>
                  <div className="ns-industry-chips">{industryChips(groupRow.industries.slice(0, 10))}</div>
                </div>
              ))}
            </div>
          </section>
        )}
        {industry !== "all" && (relatedIndustriesQuery.data?.length ?? 0) > 0 && (
          <section className="ns-industry-browse">
            <div><span className="ns-site-kicker">RELATED CATEGORIES</span><h2>Explore similar industries.</h2></div>
            <div className="ns-industry-chips">{industryChips(relatedIndustriesQuery.data || [])}</div>
          </section>
        )}
        {(industryDiscoveryQuery.data?.popular?.length ?? 0) > 0 && (
          <section className="ns-industry-browse">
            <div><span className="ns-site-kicker">MOST SAVED</span><h2>Popular with other merchants.</h2></div>
            <div className="ns-industry-chips">{industryChips(industryDiscoveryQuery.data?.popular || [])}</div>
          </section>
        )}
        {(industryDiscoveryQuery.data?.featured?.length ?? 0) > 0 && (
          <section className="ns-industry-browse">
            <div><span className="ns-site-kicker">FEATURED INDUSTRIES</span><h2>Featured business categories.</h2></div>
            <div className="ns-industry-chips">{industryChips(industryDiscoveryQuery.data?.featured || [])}</div>
          </section>
        )}
        {(industryDiscoveryQuery.data?.recentlyAdded?.length ?? 0) > 0 && (
          <section className="ns-industry-browse">
            <div><span className="ns-site-kicker">RECENTLY ADDED</span><h2>New business categories.</h2></div>
            <div className="ns-industry-chips">{industryChips(industryDiscoveryQuery.data?.recentlyAdded || [])}</div>
          </section>
        )}
        <section className="ns-market-controls">
          <div className="ns-market-search"><Search size={17} /><input value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} placeholder="Search industries, designs, business types or features" /></div>
          <select data-testid="market-industry-filter" value={industry} onChange={event => changeFilter(setIndustry)(event.target.value)}>
            <option value="all">All industries</option>
            {groups.map(groupName => <optgroup key={groupName} label={groupName}>{industryRows.filter(row => row.group === groupName).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</optgroup>)}
          </select>
          <select value={businessType} onChange={event => changeFilter(setBusinessType)(event.target.value)}>
            <option value="all">All business types</option>
            {businessTypes.map(item => <option key={item}>{item}</option>)}
          </select>
          <select value={group} onChange={event => changeFilter(setGroup)(event.target.value)}>
            <option value="all">All business groups</option>
            {groups.map(item => <option key={item}>{item}</option>)}
          </select>
          <select value={style} onChange={event => changeFilter(setStyle)(event.target.value)}>
            <option value="all">All visual styles</option>
            {styleOptions.map(item => <option key={item}>{item}</option>)}
          </select>
          <select value={layout} onChange={event => changeFilter(setLayout)(event.target.value)}>
            <option value="all">All layouts</option>
            {layoutOptions.map(item => <option key={item}>{item}</option>)}
          </select>
          <select value={feature} onChange={event => changeFilter(setFeature)(event.target.value)}>
            <option value="all">All features</option>
            {uniqueFeatures.map(item => <option key={item}>{item}</option>)}
          </select>
          <select value={access} onChange={event => { setAccess(event.target.value as typeof access); setPage(0); }}>
            <option value="all">Free and premium</option>
            <option value="Free">Free templates</option>
            <option value="Premium">Premium templates</option>
          </select>
          <select value={sort} onChange={event => { setSort(event.target.value as typeof sort); setPage(0); }}>
            <option value="featured">Featured</option>
            <option value="popular">Most popular</option>
            <option value="newest">Newest</option>
            <option value="relevance">Most relevant</option>
            <option value="name">Name A–Z</option>
          </select>
          <button data-testid="market-favourites" className={onlyFavourites ? "active" : ""} onClick={() => { setOnlyFavourites(value => !value); setPage(0); }}><Heart size={14} /> Favourites ({favourites.length})</button>
        </section>
        <div className="ns-market-results">
          <span>{total.toLocaleString("en-NG")} templates found</span>
          <span>{listQuery.isFetching ? "Updating results…" : `${user.data ? "Saved to your account" : "Favourites saved on this device"} · Page ${page + 1} · ${templates.length} shown`}</span>
        </div>
        {selectionError && <div className="ns-market-error">{selectionError}</div>}
        {listQuery.isError ? (
          <div className="ns-market-empty"><h3>Templates are temporarily unavailable.</h3><p>Refresh the page or try again shortly.</p><button onClick={() => listQuery.refetch()}>Retry</button></div>
        ) : listQuery.isLoading ? (
          <div className="ns-template-grid" aria-busy="true">{[...Array(6)].map((_, index) => <article className="ns-skeleton-card" key={index}><div className="ns-template-art" /><div className="ns-template-card-copy"><div className="ns-skeleton-line" /><div className="ns-skeleton-line short" /><div className="ns-skeleton-line" /></div></article>)}</div>
        ) : templates.length === 0 ? (
          <div className="ns-market-empty"><Search size={24} /><h3>{onlyFavourites ? "No favourites on this page yet." : "No templates match those filters."}</h3><p>Try a broader search or clear the filters.</p><button onClick={clearFilters}>Clear filters</button></div>
        ) : (
          <div className="ns-template-grid">
            {templates.map(template => {
              const art = getIndustryArtDirection(template.industrySlug, template.industryGroup);
              const cardImage = template.previewImage || TEMPLATE_IMAGE_SETS[art.imageryKey]?.[0]?.src;
              return (
              <article className="ns-template-card" key={template.id} data-template-id={template.id} data-industry-slug={template.industrySlug} data-design-key={template.designKey} data-composition={template.designConfig.composition} data-art-family={art.family} data-art-signature={art.signatureSection} data-image-set={art.imageryKey}>
                <div className={`ns-template-art art-${template.designConfig.composition}${cardImage ? " has-image" : ""}`} style={{ background: template.designConfig.palette?.[1] || "#e8e1d8", backgroundImage: cardImage ? `linear-gradient(180deg, #0b0b0b33, #0b0b0bcc), url("${cardImage}")` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}>
                  <div className="ns-template-art-top">
                    <span>{template.featured ? "FEATURED" : template.industryName}</span>
                    <button aria-label={favourites.includes(template.id) ? "Remove favourite" : "Add favourite"} disabled={user.isFetching || (!!user.data && favouritesQuery.isFetching) || toggleFavourite.isPending} onClick={() => onFavourite(template.id)}><Heart size={15} fill={favourites.includes(template.id) ? "currentColor" : "none"} /></button>
                  </div>
                  <div className="ns-template-art-layout"><div /><div /><div /><div /></div>
                  <button className="ns-art-preview" onClick={() => setPreview(template)}><Eye size={13} /> Preview design</button>
                </div>
                <div className="ns-template-card-copy">
                  <div className="ns-template-card-heading">
                    <div><span>{template.industryName}</span><h3>{template.name}</h3></div>
                    <b className={template.access === "Premium" ? "premium" : ""}>{template.access === "Premium" ? `Premium · ${template.minPlan}+` : "Free"}</b>
                  </div>
                  <p>{template.description}</p>
                  <div className="ns-template-meta"><span>{template.style}</span><span>{template.layout}</span></div>
                  <div className="ns-template-features">{template.supportedFeatures.slice(0, 3).map(item => <span key={item}>{item}</span>)}</div>
                  <div className="ns-template-card-actions">
                    <button onClick={() => setPreview(template)}>View details <ChevronRight size={13} /></button>
                    <button onClick={() => useTemplate(template)} disabled={selectTemplate.isPending || user.isLoading || (!!user.data && businessesLoading)}>Use template <ArrowUpRight size={13} /></button>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        )}
        {total > 48 && (
          <div className="ns-pagination">
            <button disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft size={14} /> Previous</button>
            <span>Page {page + 1} of {Math.ceil(total / 48)}</span>
            <button disabled={(page + 1) * 48 >= total} onClick={() => setPage(value => value + 1)}>Next <ChevronRight size={14} /></button>
          </div>
        )}
        {hasFilters && <button className="ns-clear-filters" onClick={clearFilters}><SlidersHorizontal size={13} /> Clear all filters</button>}
      </main>
      {preview && <TemplatePreviewModal template={preview} onClose={() => setPreview(null)} onSelect={() => useTemplate(preview)} />}
      {pendingTemplate && (
        <div className="ns-preview-overlay" role="dialog" aria-modal="true" aria-label="Confirm template replacement">
          <div className="ns-confirm-dialog">
            <span className="ns-site-kicker">REPLACE EXISTING TEMPLATE</span>
            <h2>Replace your current template?</h2>
            <p>Your existing website keeps its published version until you publish again. The new template configuration will replace your current draft.</p>
            <div>
              <button onClick={() => setPendingTemplate(null)}>Cancel</button>
              <button className="ns-primary-button" onClick={() => { const chosen = pendingTemplate; setPendingTemplate(null); applyTemplate(chosen, true); }}>Replace template</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TemplateAdmin() {
  const utils = trpc.useUtils();
  const industriesQuery = trpc.industryDirectory.adminList.useQuery();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "draft" | "published" | "archived">("all");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState<"all" | "Free" | "Premium">("all");
  const [page, setPage] = useState(0);
  const listQuery = trpc.templates.adminList.useQuery({
    query: query || undefined,
    status,
    industryId: industryFilter === "all" ? undefined : industryFilter,
    access: accessFilter === "all" ? undefined : accessFilter,
    limit: 48,
    offset: page * 48,
  });
  const [selectedId, setSelectedId] = useState("");
  const selected = (listQuery.data?.items || []).find(item => item.id === selectedId) || (!selectedId ? listQuery.data?.items?.[0] : undefined);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [industrySlug, setIndustrySlug] = useState("");
  const [style, setStyle] = useState("");
  const [layout, setLayout] = useState("");
  const [access, setAccess] = useState<"Free" | "Premium">("Free");
  const [minPlan, setMinPlan] = useState<"FREE" | "STARTER" | "GROWTH" | "PRO" | "BUSINESS">("FREE");
  const [featured, setFeatured] = useState(false);
  const [designKey, setDesignKey] = useState("editorial-luxe");
  const [composition, setComposition] = useState<DesignConfig["composition"]>("editorial");
  const [hero, setHero] = useState<DesignConfig["hero"]>("image");
  const [font, setFont] = useState<DesignConfig["font"]>("serif");
  const [density, setDensity] = useState<DesignConfig["density"]>("airy");
  const [palette, setPalette] = useState<string[]>(defaultDesign.palette);
  const [navigation, setNavigation] = useState("minimal top navigation");
  const [cardStyle, setCardStyle] = useState("editorial cards");
  const [signatureSection, setSignatureSection] = useState("");
  const [imageryKey, setImageryKey] = useState("community");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [sections, setSections] = useState("");
  const [supportedPagesText, setSupportedPagesText] = useState("");
  const [sampleContentText, setSampleContentText] = useState("");
  const [previewConfigText, setPreviewConfigText] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<MarketplaceTemplate | null>(null);
  const versionsQuery = trpc.templates.versions.useQuery({ id: selected?.id || "" }, { enabled: !!selected?.id });
  useEffect(() => {
    if (!selected) return;
    setName(selected.name); setDescription(selected.description); setIndustrySlug(selected.industrySlug);
    setStyle(selected.style); setLayout(selected.layout); setAccess(selected.access as "Free" | "Premium");
    setMinPlan(selected.minPlan as typeof minPlan); setFeatured(selected.featured); setDesignKey(selected.designKey);
    setComposition(selected.designConfig.composition as DesignConfig["composition"]);
    setHero(selected.designConfig.hero); setFont(selected.designConfig.font); setDensity(selected.designConfig.density);
    setPalette([...selected.designConfig.palette]); setNavigation(selected.designConfig.navigation);
    setCardStyle(selected.designConfig.cardStyle); setPreviewImage(selected.previewImage);
    const art = getIndustryArtDirection(selected.industrySlug, selected.industryGroup);
    setSignatureSection(selected.designConfig.artDirection?.signatureSection || art.signatureSection);
    setImageryKey(selected.designConfig.artDirection?.imageryKey || art.imageryKey);
    setSections(selected.designConfig.sections.join("\n"));
    setSupportedPagesText((selected.supportedPages || supportedPagesForComposition(selected.designConfig.composition)).join("\n"));
    setSampleContentText(JSON.stringify(selected.sampleContent || sampleContentForTemplate({ name: selected.name, industryName: selected.industryName, composition: selected.designConfig.composition, sections: selected.designConfig.sections, categories: selected.designConfig.modules }), null, 2));
    setPreviewConfigText(JSON.stringify(selected.previewConfig || previewConfigForTemplate(), null, 2));
  }, [selected?.id, selected?.version]);
  const update = trpc.templates.update.useMutation({
    onSuccess: async () => { setNotice("Changes saved as a new version."); await utils.templates.adminList.invalidate(); await utils.templates.versions.invalidate(); },
    onError: error => setNotice(`Could not save template: ${error.message}`),
  });
  const create = trpc.templates.create.useMutation({
    onSuccess: item => { setStatus("all"); setPage(0); setQuery(""); setSelectedId(item.id); setNotice("New draft created."); void utils.templates.adminList.invalidate(); },
    onError: error => setNotice(`Could not create template: ${error.message}`),
  });
  const duplicate = trpc.templates.duplicate.useMutation({
    onSuccess: async item => { setSelectedId(item.id); await utils.templates.adminList.invalidate(); setNotice("Duplicate created as a draft."); },
    onError: error => setNotice(`Could not duplicate template: ${error.message}`),
  });
  const setStatusMutation = trpc.templates.setStatus.useMutation({
    onSuccess: async item => { setNotice(`Template ${item.status}.`); await utils.templates.adminList.invalidate(); },
    onError: error => setNotice(`Could not change template status: ${error.message}`),
  });
  const restoreVersion = trpc.templates.restoreVersion.useMutation({
    onSuccess: async () => { setNotice("Version restored as a new draft."); await utils.templates.adminList.invalidate(); await utils.templates.versions.invalidate(); },
    onError: error => setNotice(`Could not restore version: ${error.message}`),
  });
  const parseEditorJson = () => {
    try {
      const sampleContent = JSON.parse(sampleContentText);
      const previewConfig = JSON.parse(previewConfigText);
      return { sampleContent, previewConfig };
    } catch {
      setNotice("Sample content and preview configuration must be valid JSON.");
      return null;
    }
  };
  const save = () => {
    if (!selected) return;
    const parsed = parseEditorJson();
    if (!parsed) return;
    const assignedIndustry = industriesQuery.data?.find(item => item.id === industrySlug);
    const modules = assignedIndustry?.modules || selected.designConfig.modules;
    const assignedGroup = assignedIndustry?.group || selected.industryGroup || "Commerce";
    const design = resolveIndustryDesign(designKey, industrySlug, assignedGroup);
    const sectionNames = sections.split("\n").map(value => value.trim()).filter(Boolean);
    const config: DesignConfig = {
      ...selected.designConfig, composition, hero, font, density, palette, navigation, cardStyle,
      sections: sectionNames.length ? sectionNames : sectionNamesForDesign(design, 5),
      industryName: assignedIndustry?.name || selected.industryName,
      industryGroup: assignedGroup,
      modules,
      artDirection: {
        family: design.artFamily,
        label: design.artDirection.label,
        signature: design.artDirection.signature,
        signatureSection: signatureSection || design.artDirection.signatureSection,
        conversion: design.artDirection.conversion,
        imageryKey: imageryKey || design.artDirection.imageryKey,
      },
    };
    const supportedFeatures = [...new Set([...modules, ...(assignedIndustry?.group === "Commerce" ? ["Products", "Cart"] : ["Enquiries", "Contact forms"])])];
    update.mutate({
      id: selected.id, industrySlug, name, description, style, layout, access, minPlan, featured,
      designConfig: config, supportedFeatures, designKey, previewImage, sortOrder: selected.sortOrder,
      supportedPages: supportedPagesText.split("\n").map(value => value.trim()).filter(Boolean),
      sampleContent: parsed.sampleContent, previewConfig: parsed.previewConfig,
    });
  };
  const createTemplate = () => {
    setQuery(""); setStatus("all"); setPage(0);
    const industry = industriesQuery.data?.find(item => item.active);
    if (!industry) { setNotice("Industry list is still loading. Please try again."); return; }
    setNotice("");
    const config = { ...defaultDesign, industryName: industry.name, industryGroup: industry.group, modules: industry.modules };
    create.mutate({
      industrySlug: industry.id, name: `${industry.name} — Custom concept`,
      description: "A custom starting point for businesses that need a distinctive digital presence.",
      style: "Custom design", layout: "Custom composition", designKey: "custom-concept",
      designConfig: config, supportedFeatures: industry.modules, access: "Free", minPlan: "FREE",
      featured: false, previewImage: null, sortOrder: 99,
      supportedPages: supportedPagesForComposition("editorial"),
      sampleContent: sampleContentForTemplate({ name: `${industry.name} — Custom concept`, industryName: industry.name, composition: "editorial", sections: config.sections, categories: industry.modules }),
      previewConfig: previewConfigForTemplate(),
    });
  };
  return (
    <div className="ns-template-admin">
      <header>
        <div><span className="ns-site-kicker">MARKETPLACE CMS / TEMPLATE OPERATIONS</span><h2>Manage the design library.</h2><p>{listQuery.data?.total?.toLocaleString("en-NG") || "—"} templates · version history · plan access · publishing controls</p></div>
        <button className="ns-primary-button" onClick={createTemplate} disabled={create.isPending || industriesQuery.isLoading || !industriesQuery.data?.length}>+ Create template</button>
      </header>
      <div className="ns-admin-template-layout">
        <aside className="ns-admin-template-list">
          <div className="ns-admin-list-controls">
            <div className="ns-market-search"><Search size={14} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Search templates" /></div>
            <select value={status} onChange={event => { setStatus(event.target.value as typeof status); setPage(0); }}>
              <option value="all">All statuses</option><option value="draft">Drafts</option><option value="published">Published</option><option value="archived">Archived</option>
            </select>
            <select aria-label="Filter templates by industry" value={industryFilter} onChange={event => { setIndustryFilter(event.target.value); setPage(0); }}>
              <option value="all">All industries</option>
              {(industriesQuery.data || []).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select aria-label="Filter templates by access" value={accessFilter} onChange={event => { setAccessFilter(event.target.value as typeof accessFilter); setPage(0); }}>
              <option value="all">All access tiers</option><option value="Free">Free</option><option value="Premium">Premium</option>
            </select>
          </div>
          {(listQuery.data?.items || []).map(item => (
            <button key={item.id} className={selected?.id === item.id ? "selected" : ""} onClick={() => setSelectedId(item.id)}>
              <strong>{item.name}</strong><span>{item.industryName} · {item.style}</span><small>{item.status} · v{item.version} · {item.access}</small>
            </button>
          ))}
          {(listQuery.data?.total || 0) > 48 && (
            <div className="ns-admin-pagination">
              <button disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}>Previous</button>
              <span>Page {page + 1} of {Math.ceil((listQuery.data?.total || 0) / 48)}</span>
              <button disabled={(page + 1) * 48 >= (listQuery.data?.total || 0)} onClick={() => setPage(value => value + 1)}>Next</button>
            </div>
          )}
        </aside>
        {selected ? (
          <section className="ns-admin-template-editor">
            <div className="ns-admin-editor-head">
              <div><span className="ns-site-kicker">EDIT TEMPLATE / {selected.id}</span><h3>{selected.name}</h3></div>
              <span className={`ns-template-status status-${selected.status}`}>{selected.status}</span>
            </div>
            {notice && <div className="ns-admin-notice"><Check size={14} />{notice}</div>}
            <div className="ns-admin-form-grid">
              <label>Template name<input data-testid="template-name" value={name} onChange={event => setName(event.target.value)} /></label>
              <label>Template industry<select data-testid="template-industry" value={industrySlug} onChange={event => setIndustrySlug(event.target.value)}>{(industriesQuery.data || []).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label>Design style<input value={style} onChange={event => setStyle(event.target.value)} /></label>
              <label>Layout<input value={layout} onChange={event => setLayout(event.target.value)} /></label>
              <label>Design direction<select value={designKey} onChange={event => { const key = event.target.value; setDesignKey(key); const option = designDirectionOptions.find(item => item.key === key); if (option) { setComposition(option.composition); setStyle(option.style); setLayout(option.layout); } }}>{designDirectionOptions.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}</select></label>
              <label>Composition<select value={composition} onChange={event => setComposition(event.target.value as DesignConfig["composition"])}>{["editorial","catalogue","bento","minimal","lookbook","booking","portfolio","local","trade","listing"].map(item => <option key={item}>{item}</option>)}</select></label>
              <label>Hero layout<select value={hero} onChange={event => setHero(event.target.value as DesignConfig["hero"])}>{["image","split","banner","center","editorial"].map(item => <option key={item}>{item}</option>)}</select></label>
              <label>Typography<select value={font} onChange={event => setFont(event.target.value as DesignConfig["font"])}>{["serif","sans","display"].map(item => <option key={item}>{item}</option>)}</select></label>
              <label>Content density<select value={density} onChange={event => setDensity(event.target.value as DesignConfig["density"])}>{["airy","balanced","dense"].map(item => <option key={item}>{item}</option>)}</select></label>
              <label>Navigation style<input value={navigation} onChange={event => setNavigation(event.target.value)} /></label>
              <label>Product / service card style<input value={cardStyle} onChange={event => setCardStyle(event.target.value)} /></label>
              <label>Art direction signature<input value={signatureSection} onChange={event => setSignatureSection(event.target.value)} placeholder="e.g. The current collection" /></label>
              <label>Imagery set<select value={imageryKey} onChange={event => setImageryKey(event.target.value)}>{Object.keys(TEMPLATE_IMAGE_SETS).map(key => <option key={key} value={key}>{key}</option>)}</select></label>
              <div className="wide ns-admin-art-facts"><div><span>Art family</span><strong>{getIndustryArtDirection(industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).family}</strong></div><div><span>Conversion flow</span><strong>{getIndustryArtDirection(industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).conversion}</strong></div><div><span>Image roles</span><strong>hero · story · gallery · product · detail</strong></div></div>
              <label className="wide">Hero / preview image URL<input value={previewImage || ""} onChange={event => setPreviewImage(event.target.value.trim() || null)} placeholder="/assets/your-image.jpg or https://…" /></label>
              <div className="wide ns-admin-palette-field"><span>Brand colour palette</span><div className="ns-admin-palette">{palette.map((colour, index) => <label key={index}>Colour {index + 1}<input type="color" value={colour} onChange={event => setPalette(current => current.map((value, i) => i === index ? event.target.value : value))} /></label>)}</div></div>
              <label>Access<select value={access} onChange={event => { setAccess(event.target.value as typeof access); if (event.target.value === "Free") setMinPlan("FREE"); else setMinPlan("GROWTH"); }}><option>Free</option><option>Premium</option></select></label>
              <label>Minimum plan<select value={minPlan} onChange={event => setMinPlan(event.target.value as typeof minPlan)}>{(access === "Free" ? ["FREE"] : ["GROWTH","PRO","BUSINESS"]).map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="ns-admin-featured"><input type="checkbox" checked={featured} onChange={event => setFeatured(event.target.checked)} /> Featured template</label>
              <label className="wide">Description<textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} /></label>
              <label className="wide">Homepage sections (one per line)<textarea rows={5} value={sections} onChange={event => setSections(event.target.value)} /></label>
              <label className="wide">Supported pages (one per line)<textarea rows={4} value={supportedPagesText} onChange={event => setSupportedPagesText(event.target.value)} /></label>
              <label className="wide">Sample content configuration (JSON)<textarea rows={6} value={sampleContentText} onChange={event => setSampleContentText(event.target.value)} /></label>
              <label className="wide">Preview configuration (JSON)<textarea rows={4} value={previewConfigText} onChange={event => setPreviewConfigText(event.target.value)} /></label>
            </div>
            <div className="ns-admin-editor-actions">
              <button onClick={() => setPreview({ ...selected, name, description, industrySlug, industryName: industriesQuery.data?.find(item => item.id === industrySlug)?.name || selected.industryName, industrySubcategories: industriesQuery.data?.find(item => item.id === industrySlug)?.subcategories || selected.industrySubcategories, style, layout, access, minPlan, featured, previewImage, designKey, supportedPages: supportedPagesText.split("\n").map(value => value.trim()).filter(Boolean), designConfig: { ...selected.designConfig, composition, hero, font, density, palette, navigation, cardStyle, sections: sections.split("\n").filter(Boolean), industryName: industriesQuery.data?.find(item => item.id === industrySlug)?.name || selected.industryName, industryGroup: industriesQuery.data?.find(item => item.id === industrySlug)?.group || selected.industryGroup || "Commerce", modules: industriesQuery.data?.find(item => item.id === industrySlug)?.modules || selected.designConfig.modules, artDirection: { family: resolveIndustryDesign(designKey, industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).artFamily, label: resolveIndustryDesign(designKey, industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).artDirection.label, signature: resolveIndustryDesign(designKey, industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).artDirection.signature, signatureSection, conversion: resolveIndustryDesign(designKey, industrySlug, industriesQuery.data?.find(item => item.id === industrySlug)?.group).artDirection.conversion, imageryKey } } } as MarketplaceTemplate)}><Eye size={14} /> Preview changes</button>
              <button onClick={() => { setQuery(""); setStatus("all"); setPage(0); duplicate.mutate({ id: selected.id }); }}>Duplicate</button>
              <button onClick={() => setStatusMutation.mutate({ id: selected.id, action: selected.status === "archived" ? "restore" : "archive" })}>{selected.status === "archived" ? "Restore" : "Archive"}</button>
              <button data-testid="template-save" className="ns-primary-button" onClick={save} disabled={update.isPending}>Save new version</button>
              {selected.status !== "published" && <button className="ns-primary-button" onClick={() => setStatusMutation.mutate({ id: selected.id, action: "publish" })}>Publish</button>}
            </div>
            <div className="ns-admin-version-history">
              <div><h4>Version history</h4><span>Each saved edit creates a recoverable version. Existing merchant websites keep their published snapshot.</span></div>
              {(versionsQuery.data || []).map(version => <div key={version.id}><span>Version {version.version} · {new Date(version.createdAt).toLocaleString()}</span><button onClick={() => restoreVersion.mutate({ id: selected.id, version: version.version })}>Restore</button></div>)}
            </div>
          </section>
        ) : <div className="ns-market-empty"><h3>No templates found.</h3><p>Create a template or adjust the search.</p></div>}
      </div>
      {preview && <TemplatePreviewModal template={preview} onClose={() => setPreview(null)} onSelect={() => { setNotice("Preview only. Publish the template before merchants can select it."); setPreview(null); }} />}
    </div>
  );
}

export function IndustryAdmin() {
  const utils = trpc.useUtils();
  const directoryQuery = trpc.industryDirectory.adminList.useQuery();
  const [search, setSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [group, setGroup] = useState("Commerce");
  const [subcategories, setSubcategories] = useState("");
  const [modules, setModules] = useState("");
  const [sortOrder, setSortOrder] = useState(1000);
  const [active, setActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [notice, setNotice] = useState("");
  const selected = directoryQuery.data?.find(item => item.id === selectedSlug);
  useEffect(() => {
    if (!selected) return;
    setName(selected.name); setSlug(selected.id); setDescription(selected.description || "");
    setGroup(selected.group); setSubcategories(selected.subcategories.join("\n"));
    setModules(selected.modules.join(", ")); setSortOrder(selected.sortOrder);
    setActive(selected.active); setFeatured(selected.featured);
  }, [selectedSlug, selected?.name]);
  const createIndustry = trpc.industryDirectory.create.useMutation({
    onSuccess: async item => { setSelectedSlug(item.id); setNotice("Industry created and its starter templates generated."); await utils.industryDirectory.adminList.invalidate(); await utils.industryDirectory.list.invalidate(); await utils.industryDirectory.directory.invalidate(); await utils.industryDirectory.discover.invalidate(); },
    onError: error => setNotice(error.message),
  });
  const updateIndustry = trpc.industryDirectory.update.useMutation({
    onSuccess: async item => { setSelectedSlug(item.id); setNotice("Industry settings saved."); await utils.industryDirectory.adminList.invalidate(); await utils.industryDirectory.list.invalidate(); await utils.industryDirectory.directory.invalidate(); await utils.industryDirectory.discover.invalidate(); },
    onError: error => setNotice(error.message),
  });
  const deleteIndustry = trpc.industryDirectory.delete.useMutation({
    onSuccess: async () => { setNotice("Industry deleted."); setSelectedSlug(""); await utils.industryDirectory.adminList.invalidate(); await utils.industryDirectory.list.invalidate(); await utils.industryDirectory.directory.invalidate(); await utils.industryDirectory.discover.invalidate(); },
    onError: error => setNotice(error.message),
  });
  const reset = () => {
    setSelectedSlug(""); setName(""); setSlug(""); setDescription(""); setGroup("Commerce");
    setSubcategories(""); setModules(""); setSortOrder(1000); setActive(true); setFeatured(false); setNotice("");
  };
  const save = () => {
    const businessTypes = subcategories.split(/[\n,]/).map(value => value.trim()).filter(Boolean);
    const moduleList = modules.split(",").map(value => value.trim()).filter(Boolean);
    if (!name.trim() || businessTypes.length === 0) { setNotice("Enter an industry name and at least one business type."); return; }
    if (selectedSlug) updateIndustry.mutate({ slug: selectedSlug, newSlug: slug || undefined, name, description, group: group as "Commerce" | "Food & hospitality" | "Services" | "Property & mobility" | "Creative & professional", subcategories: businessTypes, modules: moduleList, sortOrder, active, featured });
    else createIndustry.mutate({ name, slug: slug || undefined, description, group: group as "Commerce" | "Food & hospitality" | "Services" | "Property & mobility" | "Creative & professional", subcategories: businessTypes, modules: moduleList, sortOrder, featured, active });
  };
  const filtered = (directoryQuery.data || []).filter(item => `${item.name} ${item.id} ${item.group}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="ns-template-admin">
      <header>
        <div><span className="ns-site-kicker">MARKETPLACE CMS / INDUSTRY DIRECTORY</span><h2>Shape the marketplace.</h2><p>{directoryQuery.data?.length || 0} industries · {directoryQuery.data?.reduce((sum, item) => sum + item.templateCount, 0) || 0} templates · {directoryQuery.data?.reduce((sum, item) => sum + item.businessCount, 0) || 0} merchant workspaces</p></div>
        <button className="ns-primary-button" onClick={reset}>+ New industry</button>
      </header>
      <div className="ns-admin-template-layout">
        <aside className="ns-admin-template-list">
          <div className="ns-admin-list-controls"><div className="ns-market-search"><Search size={14} /><input data-testid="industry-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search industries" /></div></div>
          {filtered.map(item => (
            <button key={item.id} className={selectedSlug === item.id ? "selected" : ""} onClick={() => { setSelectedSlug(item.id); setNotice(""); }}>
              <strong>{item.name}</strong><span>{item.group} · {item.templateCount} templates</span><small>{item.active ? "active" : "inactive"}{item.featured ? " · featured" : ""} · {item.businessCount} businesses</small>
            </button>
          ))}
        </aside>
        <section className="ns-admin-template-editor">
          <div className="ns-admin-editor-head">
            <div><span className="ns-site-kicker">{selected ? `EDIT INDUSTRY / ${selected.id}` : "CREATE INDUSTRY"}</span><h3>{selected ? selected.name : "New business category"}</h3></div>
            {selected && <span className={`ns-template-status status-${selected.active ? "published" : "archived"}`}>{selected.active ? "active" : "inactive"}</span>}
          </div>
          {notice && <div className="ns-admin-notice"><Check size={14} />{notice}</div>}
          <div className="ns-admin-form-grid">
            <label>Industry name<input data-testid="industry-name" value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Beauty & skincare" /></label>
            <label>Slug<input data-testid="industry-slug" value={slug} onChange={event => setSlug(event.target.value)} placeholder="beauty-skincare" /></label>
            <label>Industry group<select data-testid="industry-group" value={group} onChange={event => setGroup(event.target.value)}>{groups.map(item => <option key={item}>{item}</option>)}</select></label>
            <label>Display order<input data-testid="industry-sort" type="number" min="0" max="10000" value={sortOrder} onChange={event => setSortOrder(Number(event.target.value) || 0)} /></label>
            <label className="wide">Description<textarea data-testid="industry-description" rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder="Explain what this industry sells and which tools it needs." /></label>
            <label className="wide">Business types / subcategories (one per line)<textarea data-testid="industry-subcategories" rows={4} value={subcategories} onChange={event => setSubcategories(event.target.value)} /></label>
            <label className="wide">Enabled content modules (comma-separated)<input data-testid="industry-modules" value={modules} onChange={event => setModules(event.target.value)} placeholder="Products, Cart, Enquiries, Bookings" /></label>
            <label className="ns-admin-featured"><input data-testid="industry-active" type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Industry active and visible in marketplace</label>
            <label className="ns-admin-featured"><input data-testid="industry-featured" type="checkbox" checked={featured} onChange={event => setFeatured(event.target.checked)} /> Featured industry</label>
          </div>
          <div className="ns-admin-editor-actions">
            {selected && <button onClick={() => window.open(`/templates?industry=${selected.id}`, "_blank")}>Preview in marketplace</button>}
            {selected && <button onClick={() => { if (window.confirm(`Delete ${selected.name}? This is only allowed when nothing references it.`)) deleteIndustry.mutate({ slug: selected.id }); }}>Delete</button>}
            <button data-testid="industry-save" className="ns-primary-button" onClick={save} disabled={createIndustry.isPending || updateIndustry.isPending}>{selected ? "Save industry" : "Create industry and seed templates"}</button>
          </div>
          {selected && <p className="ns-admin-handoff-note">This category is used by {selected.templateCount} templates and {selected.businessCount} merchant workspaces. Deactivate it to hide it from new merchants without breaking existing websites.</p>}
        </section>
      </div>
    </div>
  );
}
