import { createContext, useContext, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import {
  ArrowUpRight, Check, ChevronDown, Clock3, Mail, MapPin, Menu, Phone, Search, ShoppingBag, Star, X,
} from "lucide-react";
import type { StorefrontConfig } from "../../../../drizzle/schema";
import type {
  StorefrontPageRecord, StorefrontSection, StorefrontSectionContent,
} from "../../../../shared/storefrontContent";
import {
  storefrontDesignClasses, storefrontDesignDataAttributes, storefrontDesignFor,
  type StorefrontCardLayout, type StorefrontHeroLayout,
} from "../../../../shared/storefrontDesign";
import type { MarketplaceTemplate, TemplateBusiness, TemplateProduct } from "../template/types";
import "./storefrontSections.css";

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

const HERO_LAYOUTS: StorefrontHeroLayout[] = ["split", "cinematic", "centered", "collage", "showcase"];
const CARD_LAYOUTS: StorefrontCardLayout[] = ["editorial", "dense", "rail", "bento", "masonry", "list", "listing", "case"];

function heroLayoutFrom(value: string | undefined, fallback: StorefrontHeroLayout): StorefrontHeroLayout {
  return HERO_LAYOUTS.includes(value as StorefrontHeroLayout) ? value as StorefrontHeroLayout : fallback;
}

function cardLayoutFrom(value: string | undefined, fallback: StorefrontCardLayout): StorefrontCardLayout {
  return CARD_LAYOUTS.includes(value as StorefrontCardLayout) ? value as StorefrontCardLayout : fallback;
}

function money(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? naira.format(amount) : String(value);
}

type EnquiryPayload = {
  pageSlug: string;
  type: "contact" | "booking" | "quote" | "enquiry" | "newsletter";
  name: string;
  email?: string;
  phone?: string;
  message: string;
};

type Props = {
  template?: MarketplaceTemplate | null;
  config: StorefrontConfig;
  pages: StorefrontPageRecord[];
  page: StorefrontPageRecord;
  business: TemplateBusiness & { city?: string | null; state?: string | null; address?: string | null; description?: string | null };
  products?: TemplateProduct[];
  device?: "desktop" | "tablet" | "mobile";
  mode?: "preview" | "live";
  onNavigate?: (slug: string) => void;
  onAddToCart?: (productId: number) => void;
  onSectionClick?: (sectionId: string) => void;
  onInlineEdit?: (sectionId: string, field: string, value: string) => void;
  selectedSectionId?: string | null;
  submitEnquiry?: (payload: EnquiryPayload) => void | Promise<void>;
  enquiryPending?: boolean;
  enquiryMessage?: string;
  cartCount?: number;
};

function sectionImages(section: StorefrontSection, fallback?: string | null): string[] {
  const images = (section.content.images ?? []).filter(Boolean);
  if (images.length) return images;
  return fallback ? [fallback] : [];
}

function GeneratedArt({ tone = 0, label }: { tone?: number; label?: string }) {
  return <div className={`sf-art sf-art-${tone % 4}`} aria-hidden="true"><span>{label}</span></div>;
}

type InlineEdit = { active: boolean; onEdit: (field: string, value: string) => void };
const InlineEditContext = createContext<InlineEdit | null>(null);

function EditableText({ tag, field, value, className }: { tag: "h1" | "h2" | "h3" | "p" | "span"; field: string; value: string; className?: string }) {
  const edit = useContext(InlineEditContext);
  const Tag = tag as "h1";
  if (!edit?.active) return <Tag className={className}>{value}</Tag>;
  return <Tag
    className={`${className ?? ""} sf-inline-editable`}
    contentEditable
    suppressContentEditableWarning
    spellCheck={false}
    role="textbox"
    aria-label={`Edit ${field}`}
    onBlur={event => {
      const next = event.currentTarget.textContent?.trim() ?? "";
      if (next !== value) edit.onEdit(field, next);
    }}
    onKeyDown={event => {
      if (event.key === "Escape") { event.currentTarget.textContent = value; event.currentTarget.blur(); }
      if (event.key === "Enter" && tag !== "p") { event.preventDefault(); event.currentTarget.blur(); }
    }}
  >{value}</Tag>;
}

function SectionHeading({ content, align = "left" }: { content: StorefrontSectionContent; align?: "left" | "center" }) {
  return <div className={`sf-section-heading align-${align}`}>
    {content.eyebrow && <EditableText tag="span" field="eyebrow" className="sf-eyebrow" value={content.eyebrow} />}
    {content.title && <EditableText tag="h2" field="title" value={content.title} />}
    {content.subtitle && <EditableText tag="p" field="subtitle" className="sf-subtitle" value={content.subtitle} />}
  </div>;
}

function Cta({ label, href, variant = "solid", onClick }: { label?: string; href?: string; variant?: "solid" | "outline" | "text"; onClick?: () => void }) {
  if (!label) return null;
  if (onClick) return <button type="button" className={`sf-cta sf-cta-${variant}`} onClick={onClick}>{label} <ArrowUpRight size={14} /></button>;
  return <a className={`sf-cta sf-cta-${variant}`} href={href || "#"}>{label} <ArrowUpRight size={14} /></a>;
}

export function StorefrontPageRenderer({
  template, config, pages, page, business, products = [], device = "desktop", mode = "live",
  onNavigate, onAddToCart, onSectionClick, onInlineEdit, selectedSectionId, submitEnquiry, enquiryPending, enquiryMessage, cartCount = 0,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [localMessage, setLocalMessage] = useState("");
  const theme = config.theme;
  const design = useMemo(() => storefrontDesignFor(template ?? null), [template]);
  const palette = template?.designConfig?.palette ?? [];
  const paper = theme?.paperColor ?? palette[3] ?? "#FBFAF7";
  const ink = theme?.inkColor ?? palette[0] ?? "#292823";
  const soft = theme?.softColor ?? palette[1] ?? "#EFEAE2";
  const accent = theme?.accentColor ?? config.accentColor ?? palette[2] ?? "#F05D45";
  const headingFont = theme?.headingFont ?? config.fontFamily ?? template?.designConfig?.font ?? "serif";
  const bodyFont = theme?.fontFamily ?? "sans";
  const visiblePages = pages.filter(item => item.visible).sort((a, b) => a.sortOrder - b.sortOrder);
  const header = config.header;
  const footer = config.footer;
  const heroImage = config.heroImageUrl ?? template?.previewImage ?? null;
  const productList = useMemo(() => products.slice(0, 24), [products]);
  const heroHighlights = useMemo(() => {
    const categories = template?.sampleContent?.categories?.length
      ? template.sampleContent.categories
      : template?.designConfig?.modules ?? [];
    return categories.slice(0, 3);
  }, [template]);

  const navigate = (slug: string) => {
    setMenuOpen(false);
    if (onNavigate) onNavigate(slug);
    else {
      const isHome = slug === "home";
      window.location.href = isHome ? `/store/${business.slug ?? ""}` : `/store/${business.slug ?? ""}/${slug}`;
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>, type: EnquiryPayload["type"]) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: EnquiryPayload = {
      pageSlug: page.slug,
      type,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      message: String(form.get("message") ?? ""),
    };
    if (!payload.name.trim() || !payload.message.trim()) return;
    if (submitEnquiry) await submitEnquiry(payload);
    else {
      setLocalMessage("Thanks — this is a preview, so the message was not sent.");
      event.currentTarget.reset();
    }
  };

  const feedback = enquiryMessage || localMessage;

  const renderSection = (section: StorefrontSection, index: number) => {
    const c = section.content;
    const images = sectionImages(section, heroImage);
    switch (section.type) {
      case "hero": {
      const layout = heroLayoutFrom(section.variant, design.heroLayout);
      const copy = <>
        {c.eyebrow && <EditableText tag="span" field="eyebrow" className="sf-eyebrow" value={c.eyebrow} />}
        <EditableText tag="h1" field="title" value={c.title || business.name} />
        {c.subtitle && <EditableText tag="p" field="subtitle" value={c.subtitle} />}
        <div className="sf-hero-actions">
          <Cta label={c.ctaLabel} href={c.ctaHref} onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} />
          <Cta label={c.secondaryCtaLabel} href={c.secondaryCtaHref} variant="outline" onClick={c.secondaryCtaHref?.startsWith("/") ? () => navigate(c.secondaryCtaHref!.replace(/^\//, "") || "home") : undefined} />
        </div>
        <div className="sf-hero-proof">
          <span><Star size={13} /> 4.9 customer rating</span>
          <span><Check size={13} /> Verified Nigerian business</span>
        </div>
      </>;
      const media = <div className="sf-hero-media">
        {images[0] ? <img src={images[0]} alt={business.name} /> : <GeneratedArt tone={index} label={business.name} />}
        <div className="sf-hero-stamp"><small>EST.</small><strong>{new Date().getFullYear()}</strong></div>
      </div>;
      const tiles = [0, 1, 2].map(tile => <div className={`sf-hero-tile tile-${tile + 1}`} key={tile}>
        {images[tile] ? <img src={images[tile]} alt="" /> : <GeneratedArt tone={tile + 1} label={c.title || business.name} />}
        {tile === 0 && heroHighlights[0] && <span>{heroHighlights[0]}</span>}
      </div>);
      const showcaseLabels = c.items?.length
        ? c.items.slice(0, 3).map(item => item.title)
        : heroHighlights.length ? heroHighlights : [design.signatureSection];
      if (layout === "cinematic") return <section className="sf-hero sf-hero-cinematic" data-hero-layout="cinematic">
        <div className="sf-hero-cinematic-media">{images[0] ? <img src={images[0]} alt={business.name} /> : <GeneratedArt tone={index} label={business.name} />}</div>
        <div className="sf-hero-copy">{copy}</div>
      </section>;
      if (layout === "centered") return <section className="sf-hero sf-hero-centered" data-hero-layout="centered">
        <div className="sf-hero-copy">{copy}</div>
        {images[0] && <div className="sf-hero-media"><img src={images[0]} alt={business.name} /></div>}
      </section>;
      if (layout === "collage") return <section className="sf-hero sf-hero-collage" data-hero-layout="collage">
        <div className="sf-hero-copy">{copy}</div>
        <div className="sf-hero-collage-grid">{tiles}</div>
      </section>;
      if (layout === "showcase") return <section className="sf-hero sf-hero-showcase" data-hero-layout="showcase">
        <div className="sf-hero-copy">{copy}</div>
        <div className="sf-hero-showcase-panel">
          <span>{design.artLabel}</span>
          {showcaseLabels.map((label, itemIndex) => <button type="button" key={`${label}-${itemIndex}`} onClick={() => navigate(c.ctaHref?.replace(/^\//, "") || "shop")}>
            <small>0{itemIndex + 1}</small><strong>{label}</strong><ArrowUpRight size={13} />
          </button>)}
        </div>
      </section>;
      return <section className="sf-hero sf-hero-split" data-hero-layout="split">
        <div className="sf-hero-copy">{copy}</div>
        {media}
      </section>;
    }
      case "richText":
        return <section className={`sf-rich sf-align-${c.align ?? "left"}`}>
          <SectionHeading content={c} align={c.align ?? "left"} />
          {c.body && <EditableText tag="p" field="body" className="sf-body" value={c.body} />}
          <Cta label={c.ctaLabel} href={c.ctaHref} variant="text" onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} />
        </section>;
      case "imageText":
        return <section className="sf-image-text">
          <div className="sf-image-text-media">{images[0] ? <img src={images[0]} alt="" /> : <GeneratedArt tone={index + 1} label={c.eyebrow} />}</div>
          <div className="sf-image-text-copy"><SectionHeading content={c} />{c.body && <EditableText tag="p" field="body" className="sf-body" value={c.body} />}<Cta label={c.ctaLabel} href={c.ctaHref} variant="text" onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} /></div>
        </section>;
      case "gallery":
        return <section className="sf-gallery">
          <SectionHeading content={c} />
          <div className={`sf-gallery-grid cols-${c.columns ?? 3}`}>
            {(images.length ? images : [0, 1, 2, 3, 4, 5]).map((image, imageIndex) => <div className={`sf-gallery-item item-${imageIndex % 5}`} key={imageIndex}>
              {typeof image === "string" ? <img src={image} alt="" /> : <GeneratedArt tone={imageIndex} label={c.title} />}
            </div>)}
          </div>
        </section>;
      case "productGrid": {
        const ordered = c.source === "newArrivals"
          ? [...productList].reverse()
          : c.source === "bestSellers"
            ? [...productList].filter(product => (product.salesCount ?? 0) > 0).sort((a, b) => (b.salesCount ?? 0) - (a.salesCount ?? 0))
            : productList;
        const source = c.category ? ordered.filter(product => product.category === c.category) : ordered;
        const shown = source.slice(0, c.limit ?? 6);
        const cards = cardLayoutFrom(section.variant, design.cardLayout);
        const heading = <div className="sf-section-bar"><SectionHeading content={c} /><Cta label={c.ctaLabel} href={c.ctaHref} variant="text" onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} /></div>;
        const productCard = (product: TemplateProduct, productIndex: number) => <article className="sf-product-card" key={product.id}>
          <div className="sf-product-image">{product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <GeneratedArt tone={productIndex} label={product.category ?? "Product"} />}</div>
          <div className="sf-product-copy"><small>{product.category ?? "Featured"}</small><h3>{product.name}</h3><strong>{money(product.price)}</strong></div>
          <button type="button" className="sf-add" onClick={() => onAddToCart?.(product.id)}>Add to bag <ArrowUpRight size={13} /></button>
        </article>;
        const rowCard = (product: TemplateProduct, productIndex: number) => <div className="sf-catalogue-row" key={product.id}>
          <span className="sf-catalogue-index">0{productIndex + 1}</span>
          <div className="sf-catalogue-thumb">{product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <GeneratedArt tone={productIndex} label={product.category ?? "Product"} />}</div>
          <div className="sf-catalogue-copy"><small>{product.category ?? "Featured"}</small><strong>{product.name}</strong></div>
          <b>{money(product.price) ?? "Request a quote"}</b>
          <button type="button" className="sf-add" onClick={() => onAddToCart?.(product.id)}>{design.conversion === "cart" ? "Add to bag" : "Enquire"} <ArrowUpRight size={13} /></button>
        </div>;
        const listingCard = (product: TemplateProduct, productIndex: number) => <article className="sf-property-card" key={product.id}>
          <div className="sf-property-media">{product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <GeneratedArt tone={productIndex} label={product.category ?? "Listing"} />}<span>Available</span></div>
          <small>{product.category ?? "Listing"}</small>
          <h3>{product.name}</h3>
          <strong>{money(product.price) ?? "Price on request"}</strong>
          <button type="button" className="sf-add" onClick={() => onAddToCart?.(product.id)}>View details <ArrowUpRight size={13} /></button>
        </article>;
        const caseCard = (product: TemplateProduct, productIndex: number) => <article className="sf-case-card" key={product.id}>
          <div className="sf-case-media">{product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <GeneratedArt tone={productIndex} label={product.category ?? "Project"} />}</div>
          <small>Project / 0{productIndex + 1}</small>
          <h3>{product.name}</h3>
          {product.description && <p>{product.description}</p>}
          <button type="button" className="sf-add" onClick={() => onAddToCart?.(product.id)}>View project <ArrowUpRight size={13} /></button>
        </article>;
        const body = (() => {
          if (!shown.length) return null;
          if (cards === "list") return <div className="sf-catalogue-list">{shown.map(rowCard)}</div>;
          if (cards === "listing") return <div className="sf-property-grid">{shown.map(listingCard)}</div>;
          if (cards === "case") return <div className="sf-case-grid">{shown.map(caseCard)}</div>;
          if (cards === "rail") return <div className="sf-product-rail">{shown.map(productCard)}</div>;
          if (cards === "bento") return <div className="sf-product-bento">
            <div className="sf-bento-feature">{shown[0] && productCard(shown[0], 0)}</div>
            <div className="sf-bento-side">{shown.slice(1, 3).map((product, itemIndex) => productCard(product, itemIndex + 1))}</div>
            {shown.slice(3, 6).map((product, itemIndex) => productCard(product, itemIndex + 3))}
          </div>;
          if (cards === "masonry") return <div className="sf-product-masonry">{shown.map((product, productIndex) => <div className={`sf-masonry-item item-${(productIndex % 3) + 1}`} key={product.id}>{productCard(product, productIndex)}</div>)}</div>;
          return <div className="sf-product-grid">{shown.map(productCard)}</div>;
        })();
        return <section className="sf-products" data-card-layout={cards}>
          {heading}
          {body ?? <div className="sf-empty"><ShoppingBag size={22} /><strong>Products are on the way.</strong><p>Publish products from the merchant workspace and they will appear here.</p></div>}
        </section>;
      }
      case "categoryGrid":
        return <section className="sf-categories">
          <SectionHeading content={c} />
          <div className={`sf-category-grid cols-${c.columns ?? 3}`}>{(c.items ?? []).map((item, itemIndex) => <button type="button" key={`${item.title}-${itemIndex}`} className="sf-category" onClick={() => navigate("shop")}>
            <span>0{itemIndex + 1}</span><strong>{item.title}</strong>{item.subtitle && <small>{item.subtitle}</small>}<ArrowUpRight size={15} />
          </button>)}</div>
        </section>;
      case "services":
        return <section className="sf-services">
          <div className="sf-section-bar"><SectionHeading content={c} /><Cta label={c.ctaLabel} href={c.ctaHref} onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} /></div>
          <div className="sf-service-list">{(c.items ?? []).map((item, itemIndex) => <div className="sf-service-row" key={`${item.title}-${itemIndex}`}>
            <span className="sf-service-index">0{itemIndex + 1}</span>
            <div><strong>{item.title}</strong>{item.subtitle && <small>{item.subtitle}</small>}{item.body && <p>{item.body}</p>}</div>
            <b>{item.price ?? "Request a quote"}</b>
            <button type="button" onClick={() => navigate("booking")}>Book <ArrowUpRight size={13} /></button>
          </div>)}</div>
        </section>;
      case "pricing":
        return <section className="sf-pricing">
          <SectionHeading content={c} />
          <div className="sf-pricing-grid">{(c.items ?? []).map((item, itemIndex) => <article key={`${item.title}-${itemIndex}`} className={itemIndex === 1 ? "featured" : ""}>
            {itemIndex === 1 && <span className="sf-popular">Most popular</span>}
            <h3>{item.title}</h3><strong>{item.price}</strong><p>{item.body}</p>
            <button type="button" onClick={() => navigate("contact")}>Enquire <ArrowUpRight size={13} /></button>
          </article>)}</div>
        </section>;
      case "menu":
        return <section className="sf-menu">
          <SectionHeading content={c} />
          <div className="sf-menu-list">{(c.items ?? []).map((item, itemIndex) => <div className="sf-menu-row" key={`${item.title}-${itemIndex}`}>
            <span>0{itemIndex + 1}</span><strong>{item.title}</strong>{item.subtitle && <small>{item.subtitle}</small>}<i /><b>{item.price ?? "Ask for today's price"}</b>
          </div>)}</div>
          <Cta label={c.ctaLabel} href={c.ctaHref} onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} />
        </section>;
      case "properties":
        return <section className="sf-properties">
          <div className="sf-section-bar"><SectionHeading content={c} /><Cta label={c.ctaLabel} href={c.ctaHref} variant="text" onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} /></div>
          <div className="sf-property-grid">{(c.items ?? []).map((item, itemIndex) => <article key={`${item.title}-${itemIndex}`} className="sf-property-card">
            <div className="sf-property-media">{item.image ? <img src={item.image} alt={item.title} /> : <GeneratedArt tone={itemIndex + 2} label={item.meta ?? "Listing"} />}<span>{item.meta ?? "Available"}</span></div>
            <small>{item.subtitle ?? "Property"}</small><h3>{item.title}</h3><strong>{item.price ?? "Price on request"}</strong>
            <button type="button" onClick={() => navigate("contact")}>Request a viewing <ArrowUpRight size={13} /></button>
          </article>)}</div>
        </section>;
      case "portfolio":
        return <section className="sf-portfolio">
          <SectionHeading content={c} />
          <div className={`sf-portfolio-grid cols-${c.columns ?? 3}`}>{(c.items ?? []).map((item, itemIndex) => <article key={`${item.title}-${itemIndex}`}>
            <div className="sf-portfolio-media">{item.image ? <img src={item.image} alt={item.title} /> : <GeneratedArt tone={itemIndex} label={`PROJECT 0${itemIndex + 1}`} />}</div>
            <small>PROJECT / 0{itemIndex + 1}</small><strong>{item.title}</strong>{item.body && <p>{item.body}</p>}
          </article>)}</div>
        </section>;
      case "testimonials":
        return <section className="sf-testimonials">
          <SectionHeading content={c} />
          <div className="sf-testimonial-grid">{(c.items ?? []).map((item, itemIndex) => <figure key={`${item.title}-${itemIndex}`}>
            <div className="sf-stars">{[0, 1, 2, 3, 4].map(star => <Star key={star} size={12} fill="currentColor" />)}</div>
            <blockquote>“{item.body ?? item.title}”</blockquote>
            <figcaption><strong>{item.title}</strong><span>{item.meta ?? "Verified customer"}</span></figcaption>
          </figure>)}</div>
        </section>;
      case "reviews":
        return <section className="sf-stats-band">{(c.stats ?? []).map(stat => <div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</section>;
      case "team":
        return <section className="sf-team">
          <SectionHeading content={c} />
          <div className={`sf-team-grid cols-${c.columns ?? 3}`}>{(c.items ?? []).map((item, itemIndex) => <article key={`${item.title}-${itemIndex}`}>
            <div className="sf-team-media">{item.image ? <img src={item.image} alt={item.title} /> : <GeneratedArt tone={itemIndex + 1} label={item.title} />}</div>
            <strong>{item.title}</strong><small>{item.subtitle}</small>{item.body && <p>{item.body}</p>}
          </article>)}</div>
        </section>;
      case "stats":
        return <section className="sf-stats-band">{(c.stats ?? []).map(stat => <div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</section>;
      case "trust":
        return <section className="sf-trust">
          <SectionHeading content={c} />
          <div className={`sf-trust-grid cols-${c.columns ?? 3}`}>{(c.items ?? []).map((item, itemIndex) => <article key={`${item.title}-${itemIndex}`}><span><Check size={15} /></span><strong>{item.title}</strong>{item.body && <p>{item.body}</p>}</article>)}</div>
        </section>;
      case "delivery":
        return <section className="sf-delivery">
          <div><SectionHeading content={c} />{c.body && <EditableText tag="p" field="body" className="sf-body" value={c.body} />}</div>
          <div className="sf-delivery-items">{(c.items ?? []).map((item, itemIndex) => <div key={`${item.title}-${itemIndex}`}><Clock3 size={17} /><div><strong>{item.title}</strong><p>{item.body}</p></div></div>)}</div>
        </section>;
      case "faq":
        return <section className="sf-faq">
          <SectionHeading content={c} />
          <div className="sf-faq-list">{(c.items ?? []).map((item, itemIndex) => <details key={`${item.title}-${itemIndex}`} open={itemIndex === 0}><summary>{item.title}<ChevronDown size={16} /></summary><p>{item.body}</p></details>)}</div>
        </section>;
      case "booking":
        return <section className="sf-form-section sf-booking">
          <div className="sf-form-copy"><SectionHeading content={c} />{c.body && <EditableText tag="p" field="body" className="sf-body" value={c.body} />}<div className="sf-contact-lines">{business.phone && <span><Phone size={15} /> {business.phone}</span>}{business.contactEmail && <span><Mail size={15} /> {business.contactEmail}</span>}</div></div>
          <form onSubmit={event => submit(event, "booking")}>
            <label>Your name<input name="name" required placeholder="Full name" /></label>
            <div className="sf-form-row"><label>Phone<input name="phone" required placeholder="080 0000 0000" /></label><label>Email<input name="email" type="email" placeholder="you@example.com" /></label></div>
            <label>Preferred time<input name="message" required placeholder="e.g. Saturday morning, 10am" /></label>
            <button type="submit" disabled={enquiryPending}>{enquiryPending ? "Sending…" : c.ctaLabel || "Request booking"} <ArrowUpRight size={14} /></button>
            {feedback && <p className="sf-form-feedback" role="status"><Check size={13} /> {feedback}</p>}
          </form>
        </section>;
      case "contact":
        return <section className="sf-form-section sf-contact">
          <div className="sf-form-copy"><SectionHeading content={c} />{c.body && <EditableText tag="p" field="body" className="sf-body" value={c.body} />}<div className="sf-contact-lines">{c.phone && <span><Phone size={15} /> {c.phone}</span>}{c.email && <span><Mail size={15} /> {c.email}</span>}{c.address && <span><MapPin size={15} /> {c.address}</span>}</div></div>
          <form onSubmit={event => submit(event, "contact")}>
            <div className="sf-form-row"><label>Name<input name="name" required placeholder="Your name" /></label><label>Phone<input name="phone" placeholder="080 0000 0000" /></label></div>
            <label>Email<input name="email" type="email" placeholder="you@example.com" /></label>
            <label>Message<textarea name="message" rows={4} required placeholder="Tell the business what you need" /></label>
            <button type="submit" disabled={enquiryPending}>{enquiryPending ? "Sending…" : c.ctaLabel || "Send enquiry"} <ArrowUpRight size={14} /></button>
            {feedback && <p className="sf-form-feedback" role="status"><Check size={13} /> {feedback}</p>}
          </form>
        </section>;
      case "map":
        return <section className="sf-map">
          <div className="sf-map-copy"><SectionHeading content={c} />{c.address && <EditableText tag="p" field="body" className="sf-body" value={c.address} />}<a href={`https://maps.google.com/?q=${encodeURIComponent(c.mapQuery || c.address || business.name)}`} target="_blank" rel="noreferrer">Open in Google Maps <ArrowUpRight size={13} /></a></div>
          <div className="sf-map-art"><MapPin size={28} /><span>{c.address || "Add a business address"}</span></div>
        </section>;
      case "newsletter":
        return <section className="sf-newsletter">
          <div>{c.eyebrow && <EditableText tag="span" field="eyebrow" className="sf-eyebrow" value={c.eyebrow} />}{c.title && <EditableText tag="h2" field="title" value={c.title} />}{c.body && <EditableText tag="p" field="body" value={c.body} />}</div>
          <form onSubmit={event => submit(event, "newsletter")}>
            <input name="name" required placeholder="Your name" aria-label="Your name" />
            <input name="email" type="email" required placeholder="Email address" aria-label="Email address" />
            <input type="hidden" name="message" value="Newsletter signup" />
            <button type="submit" disabled={enquiryPending}>{enquiryPending ? "Joining…" : c.ctaLabel || "Join the list"} <ArrowUpRight size={14} /></button>
            {feedback && <p className="sf-form-feedback" role="status"><Check size={13} /> {feedback}</p>}
          </form>
        </section>;
      case "logoStrip":
        return <section className="sf-logos"><span>{c.eyebrow ?? "Trusted by"}</span><div>{(c.items ?? []).map((item, itemIndex) => <strong key={`${item.title}-${itemIndex}`}>{item.title}</strong>)}</div></section>;
      case "cta":
      default:
        return <section className="sf-closing"><div>{c.eyebrow && <EditableText tag="span" field="eyebrow" className="sf-eyebrow" value={c.eyebrow} />}{c.title && <EditableText tag="h2" field="title" value={c.title} />}{c.body && <EditableText tag="p" field="body" value={c.body} />}</div><Cta label={c.ctaLabel} href={c.ctaHref} onClick={c.ctaHref?.startsWith("/") ? () => navigate(c.ctaHref!.replace(/^\//, "") || "home") : undefined} /></section>;
    }
  };

  return <div
    className={[
      "sf-root", `sf-device-${device}`, `sf-font-${bodyFont}`, `sf-heading-${headingFont}`,
      `sf-button-${theme?.buttonStyle ?? "solid"}`, `sf-header-${header?.style ?? "minimal"}`,
      `sf-footer-${footer?.style ?? "editorial"}`,
      ...storefrontDesignClasses(design, template?.designKey),
    ].join(" ")}
    {...storefrontDesignDataAttributes(design, template?.designKey)}
    data-template-id={template?.id ?? ""}
    data-industry-slug={template?.industrySlug ?? ""}
    data-image-set={design.artFamily}
    style={{
      "--sf-paper": paper,
      "--sf-ink": ink,
      "--sf-soft": soft,
      "--sf-accent": accent,
      "--sf-radius": `${theme?.radius ?? 4}px`,
      "--sf-container": `${theme?.containerWidth ?? 1200}px`,
      "--sf-body-size": `${theme?.baseFontSize ?? 16}px`,
      "--sf-heading-scale": theme?.headingScale ?? 1,
      "--sf-spacing": theme?.sectionSpacing ?? 1,
    } as CSSProperties}
  >
    {theme?.customCss ? <style>{`@scope (.sf-root) { ${theme.customCss} }`}</style> : null}
    {header?.showAnnouncement && header.announcement && <div className="sf-announcement"><span>{header.announcement}</span>{header.announcementHref && <a href={header.announcementHref}>Learn more <ArrowUpRight size={12} /></a>}</div>}
    <header className={`sf-header sf-header-${header?.style ?? "minimal"} ${header?.sticky ? "is-sticky" : ""}`}>
      <div className="sf-header-row">
        <button type="button" className="sf-brand" onClick={() => navigate("home")}>
          {header?.logoUrl ? <img src={header.logoUrl} alt={business.name} /> : <span className="sf-brand-mark">{business.name.slice(0, 1)}</span>}
          <span><strong>{header?.logoText || business.name}</strong><small>{template?.industryName ?? "Official store"}</small></span>
        </button>
        <nav className={menuOpen ? "open" : ""}>
          {visiblePages.map(item => <button type="button" key={item.slug} className={item.slug === page.slug ? "active" : ""} onClick={() => navigate(item.slug)}>{item.navLabel}</button>)}
        </nav>
        <div className="sf-header-actions">
          {header?.showSearch && <button type="button" aria-label="Search" onClick={() => navigate("shop")}><Search size={17} /></button>}
          <button type="button" className="sf-cart" aria-label={`Basket with ${cartCount} items`}><ShoppingBag size={17} /><span>{cartCount}</span></button>
          {header?.ctaLabel && <button type="button" className="sf-header-cta" onClick={() => navigate(header.ctaHref?.replace(/^\//, "") || "contact")}>{header.ctaLabel}</button>}
          <button type="button" className="sf-menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </div>
    </header>
    <main className="sf-main">
      {page.sections.filter(section => section.visible).map((section, index) => (
        <div
          key={section.id}
          className={`sf-section sf-bg-${section.background} sf-space-${section.spacing} sf-variant-${section.variant} ${section.hideOnDesktop ? "sf-hide-desktop" : ""} ${section.hideOnMobile ? "sf-hide-mobile" : ""} ${selectedSectionId === section.id ? "is-selected" : ""} ${onSectionClick ? "is-editable" : ""}`}
          style={section.backgroundImage ? { backgroundImage: `linear-gradient(rgba(0,0,0,.38),rgba(0,0,0,.38)), url(${section.backgroundImage})` } : undefined}
          onClick={onSectionClick ? event => { event.stopPropagation(); onSectionClick(section.id); } : undefined}
          data-section-type={section.type}
          data-section-id={section.id}
        >
          {onSectionClick && <span className="sf-edit-chip">{section.type}</span>}
          <InlineEditContext.Provider value={onInlineEdit ? {
            active: selectedSectionId === section.id,
            onEdit: (field, value) => onInlineEdit(section.id, field, value),
          } : null}>
            <div className="sf-container">{renderSection(section, index)}</div>
          </InlineEditContext.Provider>
        </div>
      ))}
      {!page.sections.some(section => section.visible) && <div className="sf-empty-page"><strong>This page is ready for content.</strong><p>Add a section in the builder to bring it to life.</p></div>}
    </main>
    <footer className={`sf-footer sf-footer-${footer?.style ?? "editorial"}`}>
      <div className="sf-container sf-footer-main">
        <div className="sf-footer-brand">
          {header?.logoUrl ? <img src={header.logoUrl} alt={business.name} /> : <span className="sf-brand-mark">{business.name.slice(0, 1)}</span>}
          <strong>{business.name}</strong>
          <p>{business.description || config.description}</p>
          <div className="sf-footer-contact">
            {business.phone && <span><Phone size={14} /> {business.phone}</span>}
            {business.contactEmail && <span><Mail size={14} /> {business.contactEmail}</span>}
            {(business.address || business.city) && <span><MapPin size={14} /> {[business.address, business.city, business.state].filter(Boolean).join(", ")}</span>}
          </div>
        </div>
        <div className="sf-footer-columns">{(footer?.columns ?? []).map(column => <div key={column.title}><span>{column.title}</span>{column.links.map(link => <button type="button" key={`${column.title}-${link.label}`} onClick={() => navigate(link.href.replace(/^\//, "") || "home")}>{link.label}</button>)}</div>)}</div>
      </div>
      <div className="sf-container sf-footer-bottom">
        <span>{footer?.note || `© ${new Date().getFullYear()} ${business.name}.`}</span>
        <div>{footer?.social?.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer">{link.label}</a>)}</div>
        <small>{mode === "preview" ? "Preview" : "Powered by NaijaShop"}</small>
      </div>
    </footer>
  </div>;
}
