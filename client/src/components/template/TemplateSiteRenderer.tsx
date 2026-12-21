import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, LayoutGrid, Search, ShoppingBag, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { formatNaira } from "@/lib/demoData";
import { getIndustryAccent } from "../../../../shared/templateArtDirection";
import {
  recipeSectionVariants,
  type ContentVariant, type SectionVariant,
} from "../../../../shared/templateDesign";
import {
  industryCopyFor, resolveIndustryDesign, sectionNamesForDesign,
  type ResolvedIndustryDesign,
} from "../../../../shared/industryArtDirection";
import { imageForRole, imageSetForIndustry, type ImageRole } from "../../../../shared/templateImagery";
import type { DesignConfig, MarketplaceTemplate, TemplateBusiness, TemplateProduct } from "./types";

const defaultDesign: DesignConfig = {
  composition: "editorial", hero: "image", font: "serif", density: "airy",
  palette: ["#211F1B", "#E8DFD2", "#A88A6A", "#FAF7F1"],
  sections: ["Campaign cover", "Featured selection", "Our story", "Customer notes"],
  navigation: "minimal top navigation", cardStyle: "editorial cards",
  industryName: "Business", industryGroup: "Commerce", modules: ["Products"],
};

const fallbackProducts = ["The Signature Edit", "Everyday Essential", "The Weekend Selection"];
const fallbackCategories = ["Featured", "New arrivals", "Popular"];
const fallbackSections = ["The story", "What we offer", "Why choose us", "The next step"];


function money(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? formatNaira(amount) : String(value);
}

function sectionBody(name: string, index: number, industryName: string) {
  const bodies = [
    `A closer look at what makes ${industryName.toLowerCase()} different.`,
    "Useful details, thoughtfully presented for the people you serve.",
    "A clear process, honest information and the right next step.",
    "The people, the work and the standard behind the name.",
    "Everything you need to make a confident decision.",
  ];
  return bodies[index % bodies.length] ?? `${name} for ${industryName}.`;
}

type Panel = "cart" | "order" | "booking" | "enquiry" | "quote" | "viewing" | "reservation" | "enrolment" | null;

function SafeImage({ src, alt, palette, className, style }: {
  src?: string | null; alt: string; palette: string[]; className?: string; style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className={`ns-generated-art ${className ?? ""}`} style={{ background: `linear-gradient(135deg,${palette[1]},${palette[2]})`, ...style }} aria-hidden="true" />;
  }
  return <img src={src} alt={alt} className={className} style={style} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

type NavigationLink = { label: string; href: string };
type SocialLink = { label: string; url: string };

type SiteContext = {
  template: MarketplaceTemplate;
  recipe: ResolvedIndustryDesign;
  config: DesignConfig;
  palette: string[];
  industryName: string;
  title: string;
  categories: string[];
  products: Array<{ id: string; productId?: number; name: string; category: string; price: string | null; image: string | null }>;
  image: string | null;
  imageFor: (role: ImageRole, index?: number) => string | null;
  focalPoint: string;
  device: "desktop" | "tablet" | "mobile";
  live: boolean;
  business?: TemplateBusiness;
  menuOpen: boolean;
  setMenuOpen: (value: boolean) => void;
  panel: Panel;
  setPanel: (value: Panel) => void;
  submitted: boolean;
  setSubmitted: (value: boolean) => void;
  orderError: string;
  cart: number;
  cartItems: Record<number, number>;
  addToCart: (productId?: number) => void;
  openLead: () => void;
  ctaAction: () => void;
  createOrder: ReturnType<typeof trpc.storefront.createOrder.useMutation>;
  activeCategory: string;
  setActiveCategory: (value: string) => void;
  hasCustomCopy: boolean;
  showAnnouncement: boolean;
  announcement: string;
  navigationLinks: NavigationLink[];
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  socialLinks: SocialLink[];
  brandDescription: string;
};

function SiteNav({ ctx }: { ctx: SiteContext }) {
  const { recipe, title, menuOpen, setMenuOpen, panel, setPanel, cart, showAnnouncement, announcement, navigationLinks, logoUrl } = ctx;
  const links = (
    <nav className={menuOpen ? "nav-open" : ""}>
      {navigationLinks.map(link => <a key={`${link.label}-${link.href}`} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</a>)}
    </nav>
  );
  const conversionLabel = recipe.conversion === "cart" ? "Shop" : recipe.conversion === "order" ? "Order" : recipe.conversion === "booking" ? "Book" : recipe.conversion === "reservation" ? "Reserve" : recipe.conversion === "viewing" ? "Viewing" : recipe.conversion === "enrolment" ? "Enrol" : recipe.conversion === "quote" ? "Quote" : "Enquire";
  const actions = (
    <div className="ns-site-nav-actions">
      <button className="ns-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle website navigation"><LayoutGrid size={15} /></button>
      {recipe.conversion === "cart" || recipe.conversion === "order"
        ? <button onClick={() => setPanel(recipe.conversion === "order" ? "order" : "cart")} aria-label="Open basket"><ShoppingBag size={15} /><span>{cart}</span></button>
        : <button onClick={() => setPanel(recipe.conversion === "quote" ? "quote" : recipe.conversion === "booking" ? "booking" : recipe.conversion === "reservation" ? "reservation" : recipe.conversion === "viewing" ? "viewing" : recipe.conversion === "enrolment" ? "enrolment" : "enquiry")} aria-label={`${conversionLabel} with this business`}>{conversionLabel} <ArrowUpRight size={12} /></button>}
    </div>
  );
  const brand = <button className="ns-site-brand" onClick={() => { setPanel(null); setMenuOpen(false); }}>
    {logoUrl ? <SafeImage src={logoUrl} alt={`${title} logo`} palette={ctx.palette} className="ns-site-logo" /> : null}
    <span>{title}</span>
    <small>{recipe.artFamily.replace(/-/g, " ")}</small>
  </button>;
  const announcementBar = showAnnouncement ? <div className="ns-announcement"><span>{announcement || "Welcome to our store"}</span><span>{recipe.artDirection.label}</span></div> : null;

  if (recipe.nav === "utility") {
    return <header className="ns-site-nav nav-utility">
      {showAnnouncement && <div className="ns-utility-bar"><span>{announcement || "Free delivery on qualifying orders"}</span><span>Made for Nigerian business</span></div>}
      <div className="ns-nav-row">{brand}{links}{actions}</div>
    </header>;
  }
  if (recipe.nav === "centered") {
    return <header className="ns-site-nav nav-centered">{announcementBar}<div className="ns-nav-top">{brand}{actions}</div>{links}</header>;
  }
  if (recipe.nav === "pill") {
    return <header className="ns-site-nav nav-pill">{announcementBar}<div className="ns-nav-pill">{brand}{links}{actions}</div></header>;
  }
  if (recipe.nav === "overlay") {
    return <header className="ns-site-nav nav-overlay">{announcementBar}{brand}{links}{actions}</header>;
  }
  if (recipe.nav === "sidebar") {
    return <header className="ns-site-nav nav-sidebar">{announcementBar}<div className="ns-nav-side-top">{brand}{actions}</div>{links}<div className="ns-nav-side-foot"><span>{recipe.artDirection.label}</span><button onClick={() => setPanel(recipe.conversion === "quote" ? "quote" : "enquiry")}>Enquire <ArrowUpRight size={12} /></button></div></header>;
  }
  return <header className={`ns-site-nav nav-${recipe.nav}`}>{announcementBar}{brand}{links}{actions}</header>;
}

function HeroMedia({ ctx, className = "", role = "hero", index = 0 }: { ctx: SiteContext; className?: string; role?: ImageRole; index?: number }) {
  const src = ctx.imageFor(role, index) || ctx.image;
  return <div className={`ns-site-hero-media ${className}`} data-image-role={role}>
    <SafeImage src={src} alt={`${ctx.industryName} ${role} image`} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} />
    <span>{ctx.recipe.label}</span>
  </div>;
}

function SiteHero({ ctx }: { ctx: SiteContext }) {
  const { recipe, industryName, title, categories, openLead, image, palette } = ctx;
  const art = ctx.recipe.artDirection;
  const copy = industryCopyFor(ctx.template.industrySlug, ctx.template.industryGroup ?? ctx.template.designConfig.industryGroup);
  const heading = (ctx.hasCustomCopy ? ctx.template.sampleContent?.heroTitle : null) || copy.title;
  const subtitle = (ctx.hasCustomCopy ? ctx.template.sampleContent?.heroSubtitle : null) || copy.subtitle;
  const action = (ctx.hasCustomCopy ? ctx.template.sampleContent?.ctaLabel : null) || copy.action;
  const eyebrow = art.eyebrow || copy.eyebrow;
  const cta = <button className="ns-preview-action action-accent" onClick={ctx.ctaAction}>{action} <ArrowUpRight size={13} /></button>;
  const copyBlock = <div className="ns-site-hero-copy"><span className="ns-site-kicker">{eyebrow}</span><h2>{heading}</h2><p>{subtitle}</p><div className="ns-hero-actions">{cta}<span className="ns-hero-note">{categories.slice(0, 3).join(" · ")}</span></div></div>;
  const chips = <div className="ns-hero-chips">{categories.slice(0, 5).map(item => <button key={item} onClick={() => ctx.setActiveCategory(item)}>{item}</button>)}</div>;

  switch (recipe.hero) {
    case "cinematic":
      return <section className="ns-site-hero hero-cinematic"><div className="ns-hero-cinematic-media"><SafeImage src={ctx.imageFor("hero")} alt={`${industryName} hero`} palette={palette} style={{ objectPosition: ctx.focalPoint }} /></div>{copyBlock}</section>;
    case "centered-type":
      return <section className="ns-site-hero hero-centered-type">{copyBlock}<div className="ns-hero-centered-rule" />{chips}</section>;
    case "collage":
      return <section className="ns-site-hero hero-collage">{copyBlock}<div className="ns-hero-collage"><HeroMedia ctx={ctx} className="collage-a" /><HeroMedia ctx={ctx} className="collage-b" /><div className="collage-c" style={{ background: palette[2] }}><span>{industryName}</span><strong>{title}</strong></div></div></section>;
    case "bento":
      return <section className="ns-site-hero hero-bento">{copyBlock}<div className="ns-hero-bento"><HeroMedia ctx={ctx} className="bento-a" /><div className="bento-b" style={{ background: palette[1] }}><span>THE EDIT</span><strong>{categories[0] ?? "New arrivals"}</strong></div><div className="bento-c" style={{ background: palette[2] }}><span>START HERE</span><strong>{categories[1] ?? "Featured"}</strong></div></div></section>;
    case "search":
      return <section className="ns-site-hero hero-search">{copyBlock}<div className="ns-hero-search"><label><Search size={15} /><input aria-label="Search the collection" placeholder="Search by product, service or category" value={ctx.activeCategory} onChange={event => ctx.setActiveCategory(event.target.value)} /></label><button onClick={openLead}>Search <ArrowUpRight size={12} /></button></div>{chips}<HeroMedia ctx={ctx} /></section>;
    case "booking":
      return <section className="ns-site-hero hero-booking">{copyBlock}<div className="ns-hero-booking"><div><span>NEXT AVAILABLE</span><strong>Mon · 10:30 AM</strong><small>Example availability</small></div><div className="ns-hero-slots">{["Mon", "Tue", "Wed", "Thu"].map((day, index) => <button key={day} onClick={openLead}><span>{day}</span><strong>{["10:30", "12:00", "2:00", "3:30"][index]}</strong></button>)}</div></div><HeroMedia ctx={ctx} /></section>;
    case "menu":
      return <section className="ns-site-hero hero-menu">{copyBlock}<div className="ns-hero-menu"><span>ON THE MENU</span>{categories.slice(0, 4).map((item, index) => <button key={item} onClick={openLead}><small>0{index + 1}</small><strong>{item}</strong><span>{["From ₦8,500", "From ₦12,000", "From ₦15,000", "Ask for today's price"][index]}</span></button>)}</div><HeroMedia ctx={ctx} /></section>;
    case "lookbook":
      return <section className="ns-site-hero hero-lookbook">{copyBlock}<div className="ns-hero-lookbook">{[0, 1, 2].map(index => <div key={index} className={`lookbook-frame lookbook-${index + 1}`}><SafeImage src={ctx.imageFor("gallery", index)} alt={`${industryName} look ${index + 1}`} palette={palette} style={{ objectPosition: ctx.focalPoint }} /><span>{categories[index] ?? `Look 0${index + 1}`}</span></div>)}</div></section>;
    case "statement":
      return <section className="ns-site-hero hero-statement">{copyBlock}<div className="ns-hero-marquee"><span>{industryName} / {title} / {categories.slice(0, 2).join(" / ")} /</span></div><HeroMedia ctx={ctx} /></section>;
    case "product-stage":
      return <section className="ns-site-hero hero-product-stage">{copyBlock}<div className="ns-hero-stage"><HeroMedia ctx={ctx} /><div className="ns-stage-specs"><span>SPECIFICATION</span><strong>{categories[0] ?? "Core range"}</strong><strong>{categories[1] ?? "Trade ready"}</strong><strong>Bulk pricing available</strong></div></div></section>;
    case "split-panel":
      return <section className="ns-site-hero hero-split-panel"><div className="ns-split-copy">{copyBlock}</div><div className="ns-split-media"><HeroMedia ctx={ctx} /><div className="ns-split-badge"><span>EST.</span><strong>2026</strong></div></div></section>;
    case "campaign-cover":
      return <section className="ns-site-hero hero-campaign-cover"><div className="ns-campaign-cover-media"><HeroMedia ctx={ctx} /></div><div className="ns-campaign-cover-copy">{copyBlock}</div><div className="ns-campaign-cover-meta"><span>{art.label}</span><span>{categories.slice(0, 3).join(" / ")}</span><span>{art.signature}</span></div></section>;
    case "product-focus":
      return <section className="ns-site-hero hero-product-focus">{copyBlock}<div className="ns-product-focus"><HeroMedia ctx={ctx} role="product" /><div className="ns-product-focus-facts"><span>KEY DETAILS</span>{categories.slice(0, 4).map((item, index) => <button key={item} onClick={() => ctx.setActiveCategory(item)}><small>0{index + 1}</small><strong>{item}</strong><span>{["Available now", "Size and fit", "Colour options", "Delivery"][index]}</span></button>)}</div></div></section>;
    case "menu-board":
      return <section className="ns-site-hero hero-menu-board">{copyBlock}<div className="ns-hero-menu">{categories.slice(0, 4).map((item, index) => <button key={item} onClick={openLead}><small>0{index + 1}</small><strong>{item}</strong><span>{["From ₦8,500", "From ₦12,000", "From ₦15,000", "Ask for today's price"][index]}</span></button>)}</div><HeroMedia ctx={ctx} role="product" /></section>;
    case "package-board":
      return <section className="ns-site-hero hero-package-board">{copyBlock}<div className="ns-package-board">{["Essential", "Signature", "Full service"].map((name, index) => <button key={name} onClick={openLead}><span>0{index + 1}</span><strong>{name}</strong><small>{["Up to 50 guests", "Up to 150 guests", "Custom guest count"][index]}</small><b>{["From ₦180,000", "From ₦420,000", "Request a quote"][index]}</b></button>)}</div><HeroMedia ctx={ctx} role="story" /></section>;
    case "stay-gallery":
      return <section className="ns-site-hero hero-stay-gallery">{copyBlock}<div className="ns-stay-gallery">{[0, 1, 2].map(index => <div key={index} className={`stay-frame stay-${index + 1}`}><SafeImage src={ctx.imageFor("gallery", index)} alt={`${ctx.industryName} gallery ${index + 1}`} palette={palette} style={{ objectPosition: ctx.focalPoint }} /><span>{categories[index] ?? `Room 0${index + 1}`}</span></div>)}</div><button className="ns-preview-action action-accent" onClick={() => ctx.setPanel("reservation")}>Check availability <ArrowUpRight size={13} /></button></section>;
    case "search-results":
      return <section className="ns-site-hero hero-search-results">{copyBlock}<div className="ns-hero-search"><label><Search size={15} /><input aria-label="Search the collection" placeholder="Search by location, type or requirement" value={ctx.activeCategory} onChange={event => ctx.setActiveCategory(event.target.value)} /></label><button onClick={openLead}>Search <ArrowUpRight size={12} /></button></div><HeroMedia ctx={ctx} role="hero" /><div className="ns-search-preview">{categories.slice(0, 3).map((item, index) => <button key={item} onClick={openLead}><span>0{index + 1}</span><strong>{item}</strong><small>{["Available now", "View details", "Arrange a viewing"][index]}</small><ArrowUpRight size={13} /></button>)}</div></section>;
    case "inventory-grid":
      return <section className="ns-site-hero hero-inventory-grid">{copyBlock}<div className="ns-inventory-grid">{categories.slice(0, 3).map((item, index) => <button key={item} onClick={openLead}><SafeImage src={ctx.imageFor("product", index)} alt={`${item} ${ctx.industryName}`} palette={palette} /><span>0{index + 1}</span><strong>{item}</strong><small>{["2024 · Low mileage", "Full service history", "Inspection available"][index]}</small></button>)}</div></section>;
    case "service-trust":
      return <section className="ns-site-hero hero-service-trust">{copyBlock}<div className="ns-service-trust"><div className="ns-service-trust-list">{categories.slice(0, 4).map((item, index) => <button key={item} onClick={openLead}><span>0{index + 1}</span><strong>{item}</strong><small>{["Clear scope", "Defined next step", "Experienced team", "Aftercare"][index]}</small></button>)}</div><div className="ns-trust-badges"><span>Registered business</span><span>Verified contact</span><span>Clear pricing</span></div></div><HeroMedia ctx={ctx} role="story" /></section>;
    case "course-catalogue":
      return <section className="ns-site-hero hero-course-catalogue">{copyBlock}<div className="ns-course-catalogue">{categories.slice(0, 3).map((item, index) => <button key={item} onClick={openLead}><span>0{index + 1} / PROGRAMME</span><strong>{item}</strong><small>{["8 weeks · Beginner", "12 weeks · Intermediate", "Flexible · Advanced"][index]}</small><b>{["Enrol now", "View curriculum", "Talk to admissions"][index]}</b></button>)}</div><HeroMedia ctx={ctx} role="story" /></section>;
    case "case-study":
      return <section className="ns-site-hero hero-case-study">{copyBlock}<div className="ns-case-study"><HeroMedia ctx={ctx} role="story" /><div className="ns-case-study-outcomes">{["Challenge", "Approach", "Outcome"].map((item, index) => <div key={item}><span>0{index + 1}</span><strong>{item}</strong><small>{["The brief and the constraint", "How the work was shaped", "The measurable result"][index]}</small></div>)}</div></div></section>;
    case "coverage-map":
      return <section className="ns-site-hero hero-coverage-map">{copyBlock}<div className="ns-coverage"><div className="ns-coverage-map" aria-hidden="true"><span className="route route-a" /><span className="route route-b" /><span className="route route-c" /><i className="node node-a" /><i className="node node-b" /><i className="node node-c" /></div><div className="ns-coverage-list">{categories.slice(0, 4).map((item, index) => <div key={item}><span>0{index + 1}</span><strong>{item}</strong><small>{["Same-day", "Nationwide", "Business accounts", "Tracked"][index]}</small></div>)}</div></div></section>;
    case "craft-detail":
      return <section className="ns-site-hero hero-craft-detail">{copyBlock}<div className="ns-craft-detail"><HeroMedia ctx={ctx} role="detail" /><div className="ns-craft-facts"><span>MATERIALS AND FINISH</span>{categories.slice(0, 3).map((item, index) => <div key={item}><strong>{item}</strong><small>{["Responsibly sourced", "Hand-finished", "Made to last"][index]}</small></div>)}</div></div></section>;
    case "shelf":
      return <section className="ns-site-hero hero-shelf">{copyBlock}<div className="ns-shelf">{categories.slice(0, 5).map((item, index) => <button key={item} onClick={() => ctx.setActiveCategory(item)}><span>{item}</span><small>{["Fresh today", "Everyday essentials", "Pantry", "Drinks", "Household"][index]}</small><ArrowUpRight size={12} /></button>)}</div><HeroMedia ctx={ctx} role="product" /></section>;
    case "event-gallery":
      return <section className="ns-site-hero hero-event-gallery">{copyBlock}<div className="ns-event-gallery">{[0, 1, 2, 3].map(index => <div key={index} className={`event-frame event-${index + 1}`}><SafeImage src={ctx.imageFor("gallery", index)} alt={`${ctx.industryName} event ${index + 1}`} palette={palette} style={{ objectPosition: ctx.focalPoint }} /><span>{categories[index] ?? `Event 0${index + 1}`}</span></div>)}</div></section>;
    case "local-welcome":
      return <section className="ns-site-hero hero-local-welcome">{copyBlock}<div className="ns-local-cards">{["Opening hours", "Location", "Contact"].map((item, index) => <div key={item}><span>0{index + 1}</span><strong>{item}</strong><small>{["Mon–Sat · 9am–6pm", "Find us in the neighbourhood", "Call or send a message"][index]}</small></div>)}</div><HeroMedia ctx={ctx} role="story" /></section>;
    case "trade-spec":
      return <section className="ns-site-hero hero-trade-spec">{copyBlock}<div className="ns-trade-hero-table">{["Product", "Specification", "Order unit", "Lead time"].map((head, index) => <div key={head} className="trade-hero-head"><span>{head}</span>{categories.slice(0, 1).map(item => <strong key={item}>{["Core range", "Trade ready", "Bulk pricing", "Nationwide delivery"][index]}</strong>)}</div>)}</div><HeroMedia ctx={ctx} role="product" /></section>;
    case "editorial-split":
    default:
      return <section className="ns-site-hero hero-editorial-split">{copyBlock}<HeroMedia ctx={ctx} /></section>;
  }
}

function ProductCard({ ctx, item, index, variant }: { ctx: SiteContext; item: SiteContext["products"][number]; index: number; variant: ContentVariant }) {
  const isCommerce = !["service-list", "menu-list", "property-grid", "case-grid", "timeline"].includes(variant);
  const actionLabel = variant === "service-list" ? "Book" : variant === "menu-list" ? "Order" : variant === "property-grid" ? "View listing" : variant === "case-grid" ? "View project" : "Quick add";
  return <article className={`ns-sample-card sample-${variant}`} key={item.id} data-product-id={item.productId ?? ""}>
    <div className="ns-sample-image" style={{ background: ctx.palette[(index % 3) + 1] }}>
      <SafeImage src={item.image || ctx.imageFor("product", index)} alt={item.name} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} />
      {variant === "property-grid" && <span className="ns-listing-tag">AVAILABLE</span>}
    </div>
    <small>{item.category.toUpperCase()}</small>
    <strong>{item.name}</strong>
    <span>{item.price || (variant === "property-grid" ? "View details and availability" : "Explore details")}</span>
    <button className="ns-preview-action action-light" onClick={() => isCommerce ? ctx.addToCart(item.productId) : ctx.openLead()}>{actionLabel} <ArrowUpRight size={12} /></button>
  </article>;
}

const CONTENT_ALIASES: Record<string, ContentVariant> = {
  "collection-grid": "editorial-grid",
  "lookbook-rail": "rail",
  "size-fit": "spec-list",
  "craft-detail": "masonry",
  "gift-edit": "rail",
  "menu-board": "menu-list",
  "package-tiers": "service-list",
  "room-list": "property-grid",
  "property-results": "property-grid",
  "vehicle-list": "property-grid",
  "service-pricing": "service-list",
  "course-list": "service-list",
  "case-study-grid": "case-grid",
  "coverage-list": "spec-list",
  "clinic-services": "service-list",
  "event-gallery": "masonry",
  "shelf": "dense-grid",
  "inventory-grid": "property-grid",
  "trade-spec": "spec-list",
};

const LEGACY_COMPOSITION_CONTENT: Record<string, string> = {
  editorial: "content-editorial",
  catalogue: "content-dense",
  bento: "content-bento",
  minimal: "content-editorial",
  lookbook: "content-rail",
  booking: "content-service",
  portfolio: "content-masonry",
  local: "content-service",
  trade: "content-spec",
  listing: "content-property",
};

function ProductCollection({ ctx, variant }: { ctx: SiteContext; variant: ContentVariant }) {
  const renderVariant = CONTENT_ALIASES[variant] ?? variant;
  const legacyContent = LEGACY_COMPOSITION_CONTENT[ctx.template.designConfig.composition] ?? "";
  if (ctx.live && ctx.products.length === 0) {
    return <section className={`ns-content content-${variant} ${legacyContent}`} data-content-variant={variant} id="preview-collections">
      <div className="ns-collection-heading"><span>THE COLLECTION / {ctx.industryName.toUpperCase()}</span><h3>Products are on the way.</h3><p>This storefront is getting its catalogue ready. Products will appear here once they are published.</p></div>
    </section>;
  }
  const items = ctx.products.length ? ctx.products : fallbackProducts.map((name, index) => ({ id: name, productId: undefined, name, category: ctx.categories[index] ?? "Featured", price: null, image: null }));
  const cards = items.map((item, index) => <ProductCard key={item.id} ctx={ctx} item={item} index={index} variant={renderVariant} />);
  const heading = <div className="ns-collection-heading"><span>THE COLLECTION / {ctx.industryName.toUpperCase()}</span><h3>{ctx.categories[0] ?? "Featured selection"}</h3><p>Considered options, useful details and a clear next step.</p></div>;
  const section = (body: ReactNode) => <section className={`ns-content content-${variant} content-base-${renderVariant} ${legacyContent}`} data-content-variant={variant} id="preview-collections">{heading}{body}</section>;

  if (renderVariant === "rail") return section(<div className="ns-lookbook-rail">{cards}</div>);
  if (renderVariant === "bento") return section(<div className="ns-bento"><div className="ns-bento-feature">{cards[0]}</div><div className="ns-bento-side">{cards.slice(1, 3)}</div><div className="ns-bento-list">{items.slice(3, 6).map((item, index) => <div key={item.id}><span>0{index + 1}</span><strong>{item.name}</strong><small>{item.category}</small></div>)}</div></div>);
  if (renderVariant === "masonry") return section(<div className="ns-masonry">{cards.map((card, index) => <div key={items[index].id} className={`ns-masonry-item masonry-${(index % 3) + 1}`}>{card}</div>)}</div>);
  if (renderVariant === "spec-list") return section(<div className="ns-trade-table">{items.slice(0, 5).map((item, index) => <div key={item.id} className="trade-row"><span>0{index + 1}</span><strong>{item.name}</strong><span>{item.category}</span><span>{item.price || "Ask for pricing"}</span><button className="ns-preview-action action-dark" onClick={() => ctx.addToCart(item.productId)}>Add to order</button></div>)}</div>);
  if (renderVariant === "menu-list") return section(<div className="ns-menu-list">{items.slice(0, 5).map((item, index) => <button key={item.id} className="ns-menu-row" onClick={ctx.openLead}><span>0{index + 1}</span><strong>{item.name}</strong><i /><span>{item.price || "Ask for today's price"}</span><ArrowUpRight size={13} /></button>)}</div>);
  if (renderVariant === "property-grid") return section(<><div className="ns-property-search"><input aria-label="Search available options" placeholder="Search by location, type or requirement" value={ctx.activeCategory} onChange={event => ctx.setActiveCategory(event.target.value)} /><button onClick={ctx.openLead}><Search size={15} /> Request options</button></div><div className="ns-listing-grid">{cards}</div></>);
  if (renderVariant === "service-list") return section(<div className="ns-service-list">{items.slice(0, 5).map((item, index) => <div key={item.id}><span>0{index + 1}</span><div><strong>{item.name}</strong><small>{item.category} · Clear scope and a defined next step</small></div><b>{item.price || "Request a quote"}</b><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Book</button></div>)}</div>);
  if (renderVariant === "case-grid") return section(<div className="ns-case-grid">{items.slice(0, 3).map((item, index) => <article key={item.id} className="ns-sample-card"><div className="ns-sample-image" style={{ background: ctx.palette[(index % 3) + 1] }}><SafeImage src={item.image || ctx.imageFor("story", index)} alt={item.name} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} /></div><small>PROJECT / 0{index + 1}</small><strong>{item.name}</strong><p>{item.category} · A considered project with a clear outcome.</p><button className="ns-preview-action action-light" onClick={ctx.openLead}>View project <ArrowUpRight size={12} /></button></article>)}</div>);
  if (renderVariant === "timeline") return section(<div className="ns-timeline">{items.slice(0, 4).map((item, index) => <div key={item.id}><span>0{index + 1}</span><strong>{item.name}</strong><p>{item.category}</p></div>)}</div>);
  if (renderVariant === "lookbook") return section(<div className="ns-lookbook-grid">{cards}</div>);
  if (renderVariant === "editorial-grid") return section(<div className="ns-editorial-grid">{cards}</div>);
  return section(<div className="ns-product-grid">{cards}</div>);
}

function SiteSection({ ctx, name, index, variant }: { ctx: SiteContext; name: string; index: number; variant: SectionVariant }) {
  const body = ctx.template.sampleContent?.sections?.[index]?.body || sectionBody(name, index, ctx.industryName);
  const eyebrow = `${String(index + 1).padStart(2, "0")} / ${ctx.industryName.toUpperCase()}`;
  const heading = <div className="ns-section-heading"><span>{eyebrow}</span><h3>{name}</h3><p>{body}</p></div>;
  const id = index === 0 ? "preview-story" : undefined;
  const common = { id, "data-section-name": name, className: `ns-story-section story-${variant}` } as const;

  switch (variant) {
    case "feature":
      return <section {...common}>{heading}<div className="ns-story-feature"><SafeImage src={ctx.imageFor("story", index)} alt={`${ctx.industryName} story`} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} /><div><span>THE DETAIL</span><h4>{ctx.categories[0] ?? name}</h4><p>Thoughtful presentation, useful information and a clear reason to choose this business.</p><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Find out more <ArrowUpRight size={12} /></button></div></div></section>;
    case "grid":
      return <section {...common}>{heading}<div className="ns-story-grid">{ctx.categories.slice(0, 3).map((item, itemIndex) => <article key={item}><span>0{itemIndex + 1}</span><strong>{item}</strong><p>{sectionBody(item, itemIndex, ctx.industryName)}</p></article>)}</div></section>;
    case "gallery":
      return <section {...common}>{heading}<div className="ns-story-gallery">{[0, 1, 2, 3].map(item => <div key={item} className={`gallery-${item + 1}`}><SafeImage src={ctx.imageFor("gallery", item)} alt={`${ctx.industryName} gallery ${item + 1}`} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} /><span>{ctx.categories[item] ?? `0${item + 1}`}</span></div>)}</div></section>;
    case "story":
      return <section {...common}><div className="ns-story-feature"><div><span>THE STORY</span><h4>{name}</h4><p>{body}</p><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Read more <ArrowUpRight size={12} /></button></div><SafeImage src={ctx.imageFor("story", index)} alt={`${ctx.industryName} story`} palette={ctx.palette} style={{ objectPosition: ctx.focalPoint }} /></div></section>;
    case "quote":
      return <section {...common}><div className="ns-story-quote"><span>IN THEIR WORDS</span><blockquote>“{body}”</blockquote><small>{ctx.industryName} · customer note</small></div></section>;
    case "proof":
      return <section {...common}>{heading}<div className="ns-story-proof">{[["4.9/5", "Average customer rating"], ["2,000+", "Happy customers"], ["24h", "Typical response time"]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div></section>;
    case "process":
      return <section {...common}>{heading}<div className="ns-story-process">{["Start with a conversation", "Agree the scope and details", "Deliver with care", "Stay supported afterwards"].map((step, stepIndex) => <div key={step}><span>0{stepIndex + 1}</span><strong>{step}</strong><p>{sectionBody(step, stepIndex, ctx.industryName)}</p></div>)}</div></section>;
    case "numbers":
      return <section {...common}><div className="ns-story-numbers">{[["106", "Industries supported"], ["2,120", "Published directions"], ["390×844", "Mobile preview"]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div></section>;
    case "accordion":
      return <section {...common}>{heading}<div className="ns-story-accordion">{["What is included", "How it works", "What happens next"].map((item, itemIndex) => <details key={item} open={itemIndex === 0}><summary>{item}<ChevronDown size={14} /></summary><p>{sectionBody(item, itemIndex, ctx.industryName)}</p></details>)}</div></section>;
    case "tabs":
      return <section {...common}>{heading}<div className="ns-story-tabs">{[0, 1, 2].map(item => <div key={item}><span>{ctx.categories[item] ?? `0${item + 1}`}</span><p>{sectionBody(ctx.categories[item] ?? name, item, ctx.industryName)}</p></div>)}</div></section>;
    case "manifesto":
      return <section {...common}><div className="ns-story-manifesto"><span>OUR POINT OF VIEW</span><h3>{name}</h3><p>{body}</p><ul>{ctx.categories.slice(0, 4).map(item => <li key={item}>{item}</li>)}</ul><button className="ns-preview-action action-accent" onClick={ctx.openLead}>Start a conversation <ArrowUpRight size={12} /></button></div></section>;
    case "cta":
    default:
      return <section {...common}><div className="ns-story-cta"><div><span>THE NEXT STEP</span><h3>{name}</h3><p>{body}</p></div><button className="ns-preview-action action-accent" onClick={ctx.openLead}>Get in touch <ArrowUpRight size={12} /></button></div></section>;
  }
}

function SiteFooter({ ctx }: { ctx: SiteContext }) {
  const { recipe, title, business, industryName, live, contactEmail, contactPhone, socialLinks, brandDescription, logoUrl } = ctx;
  const email = contactEmail || business?.contactEmail || "hello@yourbusiness.ng";
  const phone = contactPhone || business?.phone || "+234 800 000 0000";
  const contact = <div><span>Contact</span><strong>{email}</strong><strong>{phone}</strong></div>;
  const social = socialLinks.length ? <div><span>Follow along</span>{socialLinks.slice(0, 3).map(link => <a key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="noreferrer">{link.label}</a>)}</div> : <div><span>Follow along</span><strong>Instagram / WhatsApp</strong></div>;
  const legal = <small>© 2026 {industryName}. {live ? "Official business storefront." : "Sample content for template preview."}</small>;
  const brand = <div>{logoUrl ? <SafeImage src={logoUrl} alt={`${title} logo`} palette={ctx.palette} className="ns-footer-logo" /> : null}<strong>{title}</strong><span>{brandDescription || (recipe.composition === "portfolio" ? "Independent creative practice" : "Made for good business.")}</span></div>;
  if (recipe.footer === "statement") return <footer id="preview-contact" className="ns-preview-footer footer-statement"><div><span>LET'S MAKE SOMETHING WORTH REMEMBERING</span><strong>{title}</strong><small>{brandDescription}</small></div><div className="ns-footer-contact">{contact}</div>{social}{legal}</footer>;
  if (recipe.footer === "columns") return <footer id="preview-contact" className="ns-preview-footer footer-columns">{brand}<div><span>Explore</span><strong>Discover</strong><strong>Our story</strong><strong>Contact</strong></div>{contact}{social}{legal}</footer>;
  if (recipe.footer === "utility") return <footer id="preview-contact" className="ns-preview-footer footer-utility"><div><strong>{title}</strong><span>Trade supply and fulfilment</span></div><div><span>SUPPORT</span><strong>Bulk orders</strong><strong>Delivery coverage</strong></div>{contact}{social}{legal}</footer>;
  if (recipe.footer === "compact") return <footer id="preview-contact" className="ns-preview-footer footer-compact">{brand}{contact}{social}{legal}</footer>;
  return <footer id="preview-contact" className="ns-preview-footer footer-editorial">{brand}{contact}{social}{legal}</footer>;
}

function SitePanel({ ctx }: { ctx: SiteContext }) {
  const { panel, setPanel, submitted, setSubmitted, cart, cartItems, business, live, createOrder, orderError, recipe, contactEmail, contactPhone } = ctx;
  if (!panel) return null;
  const heading = panel === "cart" ? `Your bag · ${cart} item(s)` : panel === "order" ? "Place an order" : panel === "booking" ? "Request an appointment" : panel === "reservation" ? "Check availability" : panel === "viewing" ? "Arrange a viewing" : panel === "enrolment" ? "Enquire about enrolment" : panel === "quote" ? "Request a quote" : "Send an enquiry";
  const intro = panel === "booking" ? "Choose a service and a time that works for you." : panel === "reservation" ? "Share your dates and the business will confirm availability." : panel === "viewing" ? "Tell the agent which property or area you would like to see." : panel === "enrolment" ? "Tell the admissions team which programme interests you." : panel === "quote" ? "Share the scope, quantity or event details so the business can quote accurately." : panel === "order" ? "Send your order request and the business will confirm pickup or delivery." : "Tell the business what you need and how to reach you.";
  const dateLabel = panel === "booking" ? "Preferred date and time" : panel === "reservation" ? "Check-in and check-out dates" : panel === "viewing" ? "Preferred viewing date" : panel === "enrolment" ? "Preferred start date" : "Preferred date";
  const detailLabel = panel === "booking" ? "Service or treatment" : panel === "reservation" ? "Room or number of guests" : panel === "viewing" ? "Property or area" : panel === "enrolment" ? "Programme or course" : panel === "quote" ? "Scope, quantity or event details" : "What do you need?";
  const email = contactEmail || business?.contactEmail;
  const phone = contactPhone || business?.phone;
  return <div className="ns-preview-panel" data-conversion={recipe.conversion}>
    <button className="ns-panel-close" onClick={() => setPanel(null)} aria-label="Close panel"><X size={15} /></button>
    {submitted ? <><Check size={22} /><h4>{live ? "Request sent" : "Request received"}</h4><p>{live ? "The business has received your request and will follow up." : "This is a sample preview interaction."}</p></> : <>
      <span className="ns-panel-preview-label">PREVIEW INTERACTION</span>
      <span className="ns-site-kicker">{recipe.artDirection.label.toUpperCase()} / {recipe.conversion.toUpperCase()}</span>
      <h4>{heading}</h4>
      <p>{intro}</p>
      {panel === "cart" && live && business?.slug ? <form onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        createOrder.mutate({
          slug: business.slug!,
          customerName: String(data.get("customerName") || ""),
          customerPhone: String(data.get("customerPhone") || ""),
          customerEmail: String(data.get("customerEmail") || ""),
          fulfillmentMethod: "pickup",
          items: Object.entries(cartItems).map(([productId, quantity]) => ({ productId: Number(productId), quantity })),
        });
      }}>
        <p>Place a pickup order with {business.name}. The business will follow up to confirm.</p>
        <input name="customerName" required placeholder="Your full name" />
        <input name="customerPhone" required placeholder="Phone number" />
        <input name="customerEmail" type="email" placeholder="Email address (optional)" />
        {orderError && <small className="ns-order-error">{orderError}</small>}
        <button type="submit" disabled={createOrder.isPending || !Object.keys(cartItems).length}>{createOrder.isPending ? "Sending order…" : "Place pickup order"} <ArrowUpRight size={12} /></button>
      </form> : panel === "cart" ? <>
        <p>Your sample items are saved in this preview basket.</p>
        <button className="ns-preview-action action-accent" onClick={() => setSubmitted(true)}>Continue to sample checkout</button>
      </> : live ? <div className="ns-live-contact"><p>Contact {business?.name || "the business"} directly to discuss your request.</p>{email && <a href={`mailto:${email}?subject=${encodeURIComponent(`${heading} — website enquiry`)}`}>Email the business</a>}{phone && <a href={`tel:${phone}`}>Call {phone}</a>}</div> : <form onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
        <input required placeholder="Your name" />
        <input required type="email" placeholder="Email address" />
        <input placeholder={dateLabel} />
        <input placeholder={detailLabel} />
        <textarea placeholder={panel === "quote" ? "Delivery location, quantities and timeline" : "Anything else the business should know"} rows={3} />
        <button type="submit">Send sample request <ArrowUpRight size={12} /></button>
      </form>}
    </>}
  </div>;
}

export function TemplateSiteRenderer({ template, subcategories = [], device, business, products, live = false, sections, hiddenSections = [], heroTitle, heroSubtitle, ctaLabel, primaryColor, accentColor, fontFamily, heroLayout = "split", showAnnouncement = true, logoUrl = null, heroImageUrl = null, sectionImages = {}, galleryImages = [], imageFocalPoint = "50% 50%", announcement = "Welcome to our store", navigationLinks = [], contactEmail = null, contactPhone = null, socialLinks = [], brandDescription = "" }: {
  template: MarketplaceTemplate;
  subcategories?: string[];
  device: "desktop" | "tablet" | "mobile";
  business?: TemplateBusiness;
  products?: TemplateProduct[];
  live?: boolean;
  sections?: string[];
  hiddenSections?: string[];
  heroTitle?: string;
  heroSubtitle?: string;
  ctaLabel?: string;
  primaryColor?: string;
  accentColor?: string;
  fontFamily?: "serif" | "sans" | "display";
  heroLayout?: "split" | "center" | "image";
  showAnnouncement?: boolean;
  logoUrl?: string | null;
  heroImageUrl?: string | null;
  sectionImages?: Record<string, string>;
  galleryImages?: string[];
  imageFocalPoint?: string;
  announcement?: string;
  navigationLinks?: Array<{ label: string; href: string }>;
  contactEmail?: string | null;
  contactPhone?: string | null;
  socialLinks?: Array<{ label: string; url: string }>;
  brandDescription?: string;
}) {
  const baseConfig = template.designConfig || defaultDesign;
  const config: DesignConfig = {
    ...baseConfig,
    font: fontFamily ?? baseConfig.font,
    palette: baseConfig.palette?.length === 4
      ? [primaryColor ?? baseConfig.palette[0], baseConfig.palette[1], accentColor ?? baseConfig.palette[2], baseConfig.palette[3]]
      : baseConfig.palette,
  };
  const recipe = resolveIndustryDesign(template.designKey || config.recipe, template.industrySlug, template.industryGroup ?? config.industryGroup);
  const palette = config.palette?.length === 4
    ? [config.palette[0], config.palette[1], getIndustryAccent(template.industrySlug, config.industryGroup, config.palette[2]), config.palette[3]]
    : defaultDesign.palette;
  const industryName = business?.name || template.industryName || config.industryName || "Your business";
  const categories = [...new Set(subcategories.length ? subcategories : (config.modules?.length ? config.modules : fallbackCategories))];
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState(0);
  const [cartItems, setCartItems] = useState<Record<number, number>>({});
  const [orderError, setOrderError] = useState("");
  const [panel, setPanel] = useState<Panel>(null);
  const [submitted, setSubmitted] = useState(false);
  const [activeCategory, setActiveCategory] = useState(categories[0] || "Featured");
  const createOrder = trpc.storefront.createOrder.useMutation({
    onSuccess: () => { setSubmitted(true); setCart(0); setCartItems({}); },
    onError: error => setOrderError(error.message),
  });
  const imageFor = (role: ImageRole, index = 0): string | null => {
    if (role === "hero") return heroImageUrl || sectionImages.hero || imageForRole(template.industrySlug, "hero") || template.previewImage;
    if (role === "gallery") return galleryImages[index] || sectionImages.gallery || imageForRole(template.industrySlug, "gallery", index) || template.previewImage;
    if (role === "story") return sectionImages.story || imageForRole(template.industrySlug, "story", index) || template.previewImage;
    if (role === "detail") return sectionImages.detail || imageForRole(template.industrySlug, "detail", index) || imageForRole(template.industrySlug, "gallery", index) || template.previewImage;
    return sectionImages.product || imageForRole(template.industrySlug, "product", index) || imageForRole(template.industrySlug, "gallery", index) || template.previewImage;
  };
  const image = imageFor("hero");
  const title = industryName.split(/and|&|,/i)[0].trim();
  const legacySections = !config.artDirection;
  const configuredSections = sections?.length
    ? sections
    : config.sections?.length && !legacySections
      ? config.sections
      : sectionNamesForDesign(recipe, config.sections?.length || 5);
  const visibleSections = configuredSections.filter(name => !hiddenSections.includes(name));
  const sectionVariants = recipeSectionVariants(recipe, visibleSections.length);
  const previewProducts = products?.length
    ? products.map(product => ({ id: String(product.id), productId: product.id, name: product.name, category: product.category || "Featured", price: money(product.price), image: product.images?.[0] || null }))
    : live ? [] : (template.sampleContent?.products?.length ? template.sampleContent.products : fallbackProducts).slice(0, 6).map((name, index) => ({ id: name, productId: undefined, name, category: template.sampleContent?.categories?.[index] ?? categories[index] ?? "Featured", price: null, image: null }));

  const addToCart = (productId?: number) => {
    setCart(value => value + 1);
    if (live && productId) setCartItems(current => ({ ...current, [productId]: (current[productId] || 0) + 1 }));
    setPanel(recipe.conversion === "order" ? "order" : "cart");
    setSubmitted(false);
    setOrderError("");
  };
  const conversionPanel = (): Panel => recipe.conversion === "quote" ? "quote" : recipe.conversion === "booking" ? "booking" : recipe.conversion === "reservation" ? "reservation" : recipe.conversion === "viewing" ? "viewing" : recipe.conversion === "enrolment" ? "enrolment" : recipe.conversion === "order" ? "order" : "enquiry";
  const openLead = () => { setPanel(conversionPanel()); setSubmitted(false); };
  const ctaAction = () => {
    if (live && (recipe.conversion === "cart" || recipe.conversion === "order")) {
      document.getElementById("preview-collections")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    openLead();
  };
  const defaultLinks = [
    { label: "Discover", href: "#preview-collections" },
    { label: "Our story", href: "#preview-story" },
    { label: "Contact", href: "#preview-contact" },
  ];
  const ctx: SiteContext = {
    template, recipe, config, palette, industryName, title, categories, products: previewProducts, image, imageFor,
    focalPoint: imageFocalPoint, device, live, business,
    menuOpen, setMenuOpen, panel, setPanel, submitted, setSubmitted, orderError, cart, cartItems, addToCart, openLead, ctaAction, createOrder, activeCategory, setActiveCategory,
    hasCustomCopy: Boolean(heroTitle || heroSubtitle || ctaLabel),
    showAnnouncement, announcement, navigationLinks: navigationLinks.length ? navigationLinks : defaultLinks,
    logoUrl, contactEmail, contactPhone, socialLinks, brandDescription,
  };
  const displayTemplate = heroTitle || heroSubtitle || ctaLabel ? {
    ...template,
    sampleContent: template.sampleContent ? {
      ...template.sampleContent,
      heroTitle: heroTitle || template.sampleContent.heroTitle,
      heroSubtitle: heroSubtitle || template.sampleContent.heroSubtitle,
      ctaLabel: ctaLabel || template.sampleContent.ctaLabel,
    } : template.sampleContent,
  } : template;
  ctx.template = displayTemplate;

  return <div
    className={`ns-preview-site composition-${config.composition} design-${template.designKey} recipe-${recipe.key} art-${recipe.artFamily} conversion-${recipe.conversion} font-${config.font} density-${config.density} device-${device} nav-${recipe.nav} type-${recipe.type} surface-${recipe.surface} motion-${recipe.motion} layout-${recipe.nav} hero-layout-${heroLayout} announcement-${showAnnouncement ? "on" : "off"}`}
    data-template-id={template.id}
    data-design-key={template.designKey}
    data-industry-slug={template.industrySlug}
    data-recipe={recipe.key}
    data-art-family={recipe.artFamily}
    data-art-signature={recipe.artSignature}
    data-art-label={recipe.artDirection.label}
    data-image-set={recipe.artDirection.imageryKey}
    data-conversion={recipe.conversion}
    data-nav={recipe.nav}
    data-hero={recipe.hero}
    data-content={recipe.content}
    data-story={recipe.story}
    data-type={recipe.type}
    data-surface={recipe.surface}
    style={{ "--ns-ink": palette[0], "--ns-soft": palette[1], "--ns-accent": palette[2], "--ns-paper": palette[3] } as CSSProperties}
  >
    <SiteNav ctx={ctx} />
    <SiteHero ctx={ctx} />
    <ProductCollection ctx={ctx} variant={recipe.content} />
    {visibleSections.map((name, index) => <SiteSection key={`${name}-${index}`} ctx={ctx} name={name} index={index} variant={sectionVariants[index]} />)}
    <SiteFooter ctx={ctx} />
    <SitePanel ctx={ctx} />
  </div>;
}
