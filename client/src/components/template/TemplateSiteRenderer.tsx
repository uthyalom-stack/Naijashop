import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Check, ChevronDown, LayoutGrid, Search, ShoppingBag, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { formatNaira } from "@/lib/demoData";
import { getIndustryAccent } from "../../../../shared/templateArtDirection";
import {
  getDesignRecipe, heroCopyFor, recipeSectionVariants, resolveIndustryRecipe,
  type ContentVariant, type DesignRecipe, type SectionVariant, type StoryVariant,
} from "../../../../shared/templateDesign";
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

type Panel = "cart" | "booking" | "enquiry" | "quote" | null;

type SiteContext = {
  template: MarketplaceTemplate;
  recipe: DesignRecipe;
  config: DesignConfig;
  palette: string[];
  industryName: string;
  title: string;
  categories: string[];
  products: Array<{ id: string; productId?: number; name: string; category: string; price: string | null; image: string | null }>;
  image: string | null;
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
  createOrder: ReturnType<typeof trpc.storefront.createOrder.useMutation>;
  activeCategory: string;
  setActiveCategory: (value: string) => void;
  hasCustomCopy: boolean;
  showAnnouncement: boolean;
};

function SiteNav({ ctx }: { ctx: SiteContext }) {
  const { recipe, title, menuOpen, setMenuOpen, panel, setPanel, cart, showAnnouncement } = ctx;
  const links = (
    <nav className={menuOpen ? "nav-open" : ""}>
      <a href="#preview-collections" onClick={() => setMenuOpen(false)}>Discover</a>
      <a href="#preview-story" onClick={() => setMenuOpen(false)}>Our story</a>
      <a href="#preview-contact" onClick={() => setMenuOpen(false)}>Contact</a>
    </nav>
  );
  const actions = (
    <div className="ns-site-nav-actions">
      <button className="ns-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle website navigation"><LayoutGrid size={15} /></button>
      <button onClick={() => setPanel("cart")} aria-label="Open basket"><ShoppingBag size={15} /><span>{cart}</span></button>
    </div>
  );
  const brand = <button className="ns-site-brand" onClick={() => { setPanel(null); setMenuOpen(false); }}>{title}<small>{recipe.composition === "portfolio" ? "creative studio" : recipe.composition === "booking" ? "studio" : "official store"}</small></button>;

  if (recipe.nav === "utility") {
    return <header className="ns-site-nav nav-utility">
      {showAnnouncement && <div className="ns-utility-bar"><span>Free delivery on qualifying orders</span><span>Made for Nigerian business</span></div>}
      <div className="ns-nav-row">{brand}{links}{actions}</div>
    </header>;
  }
  if (recipe.nav === "centered") {
    return <header className="ns-site-nav nav-centered"><div className="ns-nav-top">{brand}{actions}</div>{links}</header>;
  }
  if (recipe.nav === "pill") {
    return <header className="ns-site-nav nav-pill"><div className="ns-nav-pill">{brand}{links}{actions}</div></header>;
  }
  if (recipe.nav === "overlay") {
    return <header className="ns-site-nav nav-overlay">{brand}{links}{actions}</header>;
  }
  if (recipe.nav === "sidebar") {
    return <header className="ns-site-nav nav-sidebar"><div className="ns-nav-side-top">{brand}{actions}</div>{links}<div className="ns-nav-side-foot"><span>Explore the collection</span><button onClick={() => setPanel("enquiry")}>Enquire <ArrowUpRight size={12} /></button></div></header>;
  }
  return <header className={`ns-site-nav nav-${recipe.nav}`}>{brand}{links}{actions}</header>;
}

function HeroMedia({ ctx, className = "" }: { ctx: SiteContext; className?: string }) {
  const { image, recipe, palette } = ctx;
  return <div className={`ns-site-hero-media ${className}`}>
    {image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(135deg,${palette[1]},${palette[2]})` }} aria-hidden="true" />}
    <span>{recipe.label}</span>
  </div>;
}

function SiteHero({ ctx }: { ctx: SiteContext }) {
  const { recipe, industryName, title, categories, openLead, image, palette } = ctx;
  const copy = heroCopyFor(ctx.template.industrySlug, ctx.template.industryGroup ?? ctx.template.designConfig.industryGroup);
  const heading = (ctx.hasCustomCopy ? ctx.template.sampleContent?.heroTitle : null) || copy.title;
  const subtitle = (ctx.hasCustomCopy ? ctx.template.sampleContent?.heroSubtitle : null) || copy.subtitle;
  const action = (ctx.hasCustomCopy ? ctx.template.sampleContent?.ctaLabel : null) || copy.action;
  const eyebrow = copy.eyebrow;
  const cta = <button className="ns-preview-action action-accent" onClick={openLead}>{action} <ArrowUpRight size={13} /></button>;
  const copyBlock = <div className="ns-site-hero-copy"><span className="ns-site-kicker">{eyebrow}</span><h2>{heading}</h2><p>{subtitle}</p><div className="ns-hero-actions">{cta}<span className="ns-hero-note">{categories.slice(0, 3).join(" · ")}</span></div></div>;
  const chips = <div className="ns-hero-chips">{categories.slice(0, 5).map(item => <button key={item} onClick={() => ctx.setActiveCategory(item)}>{item}</button>)}</div>;

  switch (recipe.hero) {
    case "cinematic":
      return <section className="ns-site-hero hero-cinematic"><div className="ns-hero-cinematic-media">{image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(120deg,${palette[0]},${palette[2]})` }} />}</div>{copyBlock}</section>;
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
      return <section className="ns-site-hero hero-lookbook">{copyBlock}<div className="ns-hero-lookbook">{[0, 1, 2].map(index => <div key={index} className={`lookbook-frame lookbook-${index + 1}`}>{image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(${140 + index * 20}deg,${palette[1]},${palette[2]})` }} />}<span>{categories[index] ?? `Look 0${index + 1}`}</span></div>)}</div></section>;
    case "statement":
      return <section className="ns-site-hero hero-statement">{copyBlock}<div className="ns-hero-marquee"><span>{industryName} / {title} / {categories.slice(0, 2).join(" / ")} /</span></div><HeroMedia ctx={ctx} /></section>;
    case "product-stage":
      return <section className="ns-site-hero hero-product-stage">{copyBlock}<div className="ns-hero-stage"><HeroMedia ctx={ctx} /><div className="ns-stage-specs"><span>SPECIFICATION</span><strong>{categories[0] ?? "Core range"}</strong><strong>{categories[1] ?? "Trade ready"}</strong><strong>Bulk pricing available</strong></div></div></section>;
    case "split-panel":
      return <section className="ns-site-hero hero-split-panel"><div className="ns-split-copy">{copyBlock}</div><div className="ns-split-media"><HeroMedia ctx={ctx} /><div className="ns-split-badge"><span>EST.</span><strong>2026</strong></div></div></section>;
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
      {item.image ? <img src={item.image} alt={item.name} /> : <div className="ns-generated-art" style={{ background: `linear-gradient(135deg,${ctx.palette[1]},${ctx.palette[2]})` }} aria-hidden="true" />}
      {variant === "property-grid" && <span className="ns-listing-tag">AVAILABLE</span>}
    </div>
    <small>{item.category.toUpperCase()}</small>
    <strong>{item.name}</strong>
    <span>{item.price || (variant === "property-grid" ? "View details and availability" : "Explore details")}</span>
    <button className="ns-preview-action action-light" onClick={() => isCommerce ? ctx.addToCart(item.productId) : ctx.openLead()}>{actionLabel} <ArrowUpRight size={12} /></button>
  </article>;
}

function ProductCollection({ ctx, variant }: { ctx: SiteContext; variant: ContentVariant }) {
  if (ctx.live && ctx.products.length === 0) {
    return <section className={`ns-content content-${variant}`} id="preview-collections">
      <div className="ns-collection-heading"><span>THE COLLECTION / {ctx.industryName.toUpperCase()}</span><h3>Products are on the way.</h3><p>This storefront is getting its catalogue ready. Products will appear here once they are published.</p></div>
    </section>;
  }
  const items = ctx.products.length ? ctx.products : fallbackProducts.map((name, index) => ({ id: name, productId: undefined, name, category: ctx.categories[index] ?? "Featured", price: null, image: null }));
  const cards = items.map((item, index) => <ProductCard key={item.id} ctx={ctx} item={item} index={index} variant={variant} />);
  const heading = <div className="ns-collection-heading"><span>THE COLLECTION / {ctx.industryName.toUpperCase()}</span><h3>{ctx.categories[0] ?? "Featured selection"}</h3><p>Considered options, useful details and a clear next step.</p></div>;

  if (variant === "rail") return <section className="ns-content content-rail" id="preview-collections">{heading}<div className="ns-lookbook-rail">{cards}</div></section>;
  if (variant === "bento") return <section className="ns-content content-bento" id="preview-collections">{heading}<div className="ns-bento"><div className="ns-bento-feature">{cards[0]}</div><div className="ns-bento-side">{cards.slice(1, 3)}</div><div className="ns-bento-list">{items.slice(3, 6).map((item, index) => <div key={item.id}><span>0{index + 1}</span><strong>{item.name}</strong><small>{item.category}</small></div>)}</div></div></section>;
  if (variant === "masonry") return <section className="ns-content content-masonry" id="preview-collections">{heading}<div className="ns-masonry">{cards.map((card, index) => <div key={items[index].id} className={`ns-masonry-item masonry-${(index % 3) + 1}`}>{card}</div>)}</div></section>;
  if (variant === "spec-list") return <section className="ns-content content-spec" id="preview-collections">{heading}<div className="ns-trade-table">{items.slice(0, 5).map((item, index) => <div key={item.id} className="trade-row"><span>0{index + 1}</span><strong>{item.name}</strong><span>{item.category}</span><span>{item.price || "Ask for pricing"}</span><button className="ns-preview-action action-dark" onClick={() => ctx.addToCart(item.productId)}>Add to order</button></div>)}</div></section>;
  if (variant === "menu-list") return <section className="ns-content content-menu" id="preview-collections">{heading}<div className="ns-menu-list">{items.slice(0, 5).map((item, index) => <button key={item.id} className="ns-menu-row" onClick={ctx.openLead}><span>0{index + 1}</span><strong>{item.name}</strong><i /><span>{item.price || "Ask for today's price"}</span><ArrowUpRight size={13} /></button>)}</div></section>;
  if (variant === "property-grid") return <section className="ns-content content-property" id="preview-collections">{heading}<div className="ns-property-search"><input aria-label="Search available options" placeholder="Search by location, type or requirement" value={ctx.activeCategory} onChange={event => ctx.setActiveCategory(event.target.value)} /><button onClick={ctx.openLead}><Search size={15} /> Request options</button></div><div className="ns-listing-grid">{cards}</div></section>;
  if (variant === "service-list") return <section className="ns-content content-service" id="preview-collections">{heading}<div className="ns-service-list">{items.slice(0, 5).map((item, index) => <div key={item.id}><span>0{index + 1}</span><div><strong>{item.name}</strong><small>{item.category} · Clear scope and a defined next step</small></div><b>{item.price || "Request a quote"}</b><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Book</button></div>)}</div></section>;
  if (variant === "case-grid") return <section className="ns-content content-case" id="preview-collections">{heading}<div className="ns-case-grid">{items.slice(0, 3).map((item, index) => <article key={item.id} className="ns-sample-card"><div className="ns-sample-image" style={{ background: ctx.palette[(index % 3) + 1] }}>{item.image ? <img src={item.image} alt={item.name} /> : <div className="ns-generated-art" style={{ background: `linear-gradient(135deg,${ctx.palette[1]},${ctx.palette[2]})` }} />}</div><small>PROJECT / 0{index + 1}</small><strong>{item.name}</strong><p>{item.category} · A considered project with a clear outcome.</p><button className="ns-preview-action action-light" onClick={ctx.openLead}>View project <ArrowUpRight size={12} /></button></article>)}</div></section>;
  if (variant === "timeline") return <section className="ns-content content-timeline" id="preview-collections">{heading}<div className="ns-timeline">{items.slice(0, 4).map((item, index) => <div key={item.id}><span>0{index + 1}</span><strong>{item.name}</strong><p>{item.category}</p></div>)}</div></section>;
  if (variant === "lookbook") return <section className="ns-content content-lookbook" id="preview-collections">{heading}<div className="ns-lookbook-grid">{cards}</div></section>;
  if (variant === "editorial-grid") return <section className="ns-content content-editorial" id="preview-collections">{heading}<div className="ns-editorial-grid">{cards}</div></section>;
  return <section className="ns-content content-dense" id="preview-collections">{heading}<div className="ns-product-grid">{cards}</div></section>;
}

function SiteSection({ ctx, name, index, variant }: { ctx: SiteContext; name: string; index: number; variant: SectionVariant }) {
  const body = ctx.template.sampleContent?.sections?.[index]?.body || sectionBody(name, index, ctx.industryName);
  const image = ctx.image;
  const eyebrow = `${String(index + 1).padStart(2, "0")} / ${ctx.industryName.toUpperCase()}`;
  const heading = <div className="ns-section-heading"><span>{eyebrow}</span><h3>{name}</h3><p>{body}</p></div>;
  const id = index === 0 ? "preview-story" : undefined;
  const common = { id, "data-section-name": name, className: `ns-story-section story-${variant}` } as const;

  switch (variant) {
    case "feature":
      return <section {...common}>{heading}<div className="ns-story-feature">{image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(135deg,${ctx.palette[1]},${ctx.palette[2]})` }} />}<div><span>THE DETAIL</span><h4>{ctx.categories[0] ?? name}</h4><p>Thoughtful presentation, useful information and a clear reason to choose this business.</p><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Find out more <ArrowUpRight size={12} /></button></div></div></section>;
    case "grid":
      return <section {...common}>{heading}<div className="ns-story-grid">{ctx.categories.slice(0, 3).map((item, itemIndex) => <article key={item}><span>0{itemIndex + 1}</span><strong>{item}</strong><p>{sectionBody(item, itemIndex, ctx.industryName)}</p></article>)}</div></section>;
    case "gallery":
      return <section {...common}>{heading}<div className="ns-story-gallery">{[0, 1, 2, 3].map(item => <div key={item} className={`gallery-${item + 1}`}>{image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(${120 + item * 30}deg,${ctx.palette[1]},${ctx.palette[2]})` }} />}<span>{ctx.categories[item] ?? `0${item + 1}`}</span></div>)}</div></section>;
    case "story":
      return <section {...common}><div className="ns-story-feature"><div><span>THE STORY</span><h4>{name}</h4><p>{body}</p><button className="ns-preview-action action-dark" onClick={ctx.openLead}>Read more <ArrowUpRight size={12} /></button></div>{image ? <img src={image} alt="" /> : <div className="ns-generated-art" style={{ background: `linear-gradient(135deg,${ctx.palette[1]},${ctx.palette[2]})` }} />}</div></section>;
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
  const { recipe, title, business, industryName, live } = ctx;
  const contact = <div><span>Contact</span><strong>{business?.contactEmail || "hello@yourbusiness.ng"}</strong><strong>{business?.phone || "+234 800 000 0000"}</strong></div>;
  const legal = <small>© 2026 {industryName}. {live ? "Official business storefront." : "Sample content for template preview."}</small>;
  if (recipe.footer === "statement") return <footer id="preview-contact" className="ns-preview-footer footer-statement"><div><span>LET'S MAKE SOMETHING WORTH REMEMBERING</span><strong>{title}</strong></div><div className="ns-footer-contact">{contact}</div>{legal}</footer>;
  if (recipe.footer === "columns") return <footer id="preview-contact" className="ns-preview-footer footer-columns"><div><strong>{title}</strong><span>{recipe.label}</span></div><div><span>Explore</span><strong>Discover</strong><strong>Our story</strong><strong>Contact</strong></div>{contact}{legal}</footer>;
  if (recipe.footer === "utility") return <footer id="preview-contact" className="ns-preview-footer footer-utility"><div><strong>{title}</strong><span>Trade supply and fulfilment</span></div><div><span>SUPPORT</span><strong>Bulk orders</strong><strong>Delivery coverage</strong></div>{contact}{legal}</footer>;
  if (recipe.footer === "compact") return <footer id="preview-contact" className="ns-preview-footer footer-compact"><div><strong>{title}</strong><span>{recipe.label}</span></div>{contact}{legal}</footer>;
  return <footer id="preview-contact" className="ns-preview-footer footer-editorial"><div><strong>{title}</strong><span>{recipe.composition === "portfolio" ? "Independent creative practice" : "Made for good business."}</span></div>{contact}<div><span>Follow along</span><strong>Instagram / WhatsApp</strong></div>{legal}</footer>;
}

function SitePanel({ ctx }: { ctx: SiteContext }) {
  const { panel, setPanel, submitted, setSubmitted, cart, cartItems, business, live, createOrder, orderError } = ctx;
  if (!panel) return null;
  return <div className="ns-preview-panel">
    <button className="ns-panel-close" onClick={() => setPanel(null)} aria-label="Close panel"><X size={15} /></button>
    {submitted ? <><Check size={22} /><h4>{live ? "Order request sent" : "Request received"}</h4><p>{live ? "The business has received your pickup order request." : "This is a sample preview interaction."}</p></> : <>
      <span className="ns-site-kicker">PREVIEW INTERACTION</span>
      <h4>{panel === "cart" ? `Your bag · ${cart} item(s)` : panel === "booking" ? "Request an appointment" : panel === "quote" ? "Request trade pricing" : "Send an enquiry"}</h4>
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
      </> : live ? <div className="ns-live-contact"><p>Contact {business?.name || "the business"} directly to discuss your request.</p>{business?.contactEmail && <a href={`mailto:${business.contactEmail}?subject=${encodeURIComponent("Website enquiry")}`}>Email the business</a>}{business?.phone && <a href={`tel:${business.phone}`}>Call {business.phone}</a>}</div> : <form onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
        <input required placeholder="Your name" />
        <input required type="email" placeholder="Email address" />
        <textarea placeholder={panel === "booking" ? "Preferred date or service" : "Tell us what you need"} rows={3} />
        <button type="submit">Send sample request <ArrowUpRight size={12} /></button>
      </form>}
    </>}
  </div>;
}

export function TemplateSiteRenderer({ template, subcategories = [], device, business, products, live = false, sections, hiddenSections = [], heroTitle, heroSubtitle, ctaLabel, primaryColor, accentColor, fontFamily, heroLayout = "split", showAnnouncement = true }: {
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
}) {
  const baseConfig = template.designConfig || defaultDesign;
  const config: DesignConfig = {
    ...baseConfig,
    font: fontFamily ?? baseConfig.font,
    palette: baseConfig.palette?.length === 4
      ? [primaryColor ?? baseConfig.palette[0], baseConfig.palette[1], accentColor ?? baseConfig.palette[2], baseConfig.palette[3]]
      : baseConfig.palette,
  };
  const recipe = resolveIndustryRecipe(template.designKey || config.recipe, template.industryGroup ?? config.industryGroup);
  const palette = config.palette?.length === 4
    ? [config.palette[0], config.palette[1], getIndustryAccent(template.industrySlug, config.industryGroup, config.palette[2]), config.palette[3]]
    : defaultDesign.palette;
  const industryName = business?.name || template.industryName || config.industryName || "Your business";
  const categories = subcategories.length ? subcategories : (config.modules?.length ? config.modules : fallbackCategories);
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
  const image = template.previewImage || null;
  const title = industryName.split(/and|&|,/i)[0].trim();
  const configuredSections = (sections?.length ? sections : config.sections?.length ? config.sections : template.sampleContent?.sections?.map(section => section.title) ?? fallbackSections);
  const visibleSections = configuredSections.filter(name => !hiddenSections.includes(name));
  const sectionVariants = recipeSectionVariants(recipe, visibleSections.length);
  const previewProducts = products?.length
    ? products.map(product => ({ id: String(product.id), productId: product.id, name: product.name, category: product.category || "Featured", price: money(product.price), image: product.images?.[0] || null }))
    : live ? [] : (template.sampleContent?.products?.length ? template.sampleContent.products : fallbackProducts).slice(0, 6).map((name, index) => ({ id: name, productId: undefined, name, category: template.sampleContent?.categories?.[index] ?? categories[index] ?? "Featured", price: null, image: null }));

  const addToCart = (productId?: number) => {
    setCart(value => value + 1);
    if (live && productId) setCartItems(current => ({ ...current, [productId]: (current[productId] || 0) + 1 }));
    setPanel("cart");
    setSubmitted(false);
    setOrderError("");
  };
  const openLead = () => {
    setPanel(["booking", "menu", "service-list", "split-panel"].includes(recipe.hero) || ["service-list", "menu-list"].includes(recipe.content) ? "booking" : ["product-stage", "spec-list"].includes(recipe.hero) || recipe.content === "spec-list" ? "quote" : "enquiry");
    setSubmitted(false);
  };
  const ctx: SiteContext = {
    template, recipe, config, palette, industryName, title, categories, products: previewProducts, image, device, live, business,
    menuOpen, setMenuOpen, panel, setPanel, submitted, setSubmitted, orderError, cart, cartItems, addToCart, openLead, createOrder, activeCategory, setActiveCategory,
    hasCustomCopy: Boolean(heroTitle || heroSubtitle || ctaLabel),
    showAnnouncement,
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
    className={`ns-preview-site composition-${config.composition} design-${template.designKey} recipe-${recipe.key} font-${config.font} density-${config.density} device-${device} nav-${recipe.nav} type-${recipe.type} surface-${recipe.surface} motion-${recipe.motion} layout-${recipe.nav} hero-layout-${heroLayout} announcement-${showAnnouncement ? "on" : "off"}`}
    data-template-id={template.id}
    data-design-key={template.designKey}
    data-industry-slug={template.industrySlug}
    data-recipe={recipe.key}
    data-nav={recipe.nav}
    data-hero={recipe.hero}
    data-content={recipe.content}
    data-story={recipe.story}
    data-type={recipe.type}
    data-surface={recipe.surface}
    style={{ "--ns-ink": palette[0], "--ns-soft": palette[1], "--ns-accent": palette[2], "--ns-paper": palette[3] } as CSSProperties}
  >
    {showAnnouncement && recipe.nav !== "utility" && <div className="ns-announcement"><span>Free delivery on qualifying orders</span><span>Made for Nigerian business</span></div>}
    <SiteNav ctx={ctx} />
    <SiteHero ctx={ctx} />
    <ProductCollection ctx={ctx} variant={recipe.content} />
    {visibleSections.map((name, index) => <SiteSection key={`${name}-${index}`} ctx={ctx} name={name} index={index} variant={sectionVariants[index]} />)}
    <SiteFooter ctx={ctx} />
    <SitePanel ctx={ctx} />
  </div>;
}
