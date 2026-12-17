import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  CreditCard,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Globe2,
  Headphones,
  LayoutDashboard,
  Image,
  LifeBuoy,
  LockKeyhole,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Package,
  Palette,
  Plus,
  ReceiptText,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  UserPlus,
  WalletCards,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AuthPage from "@/components/AuthPage";
import AccountRecovery from "@/pages/AccountRecovery";
import {
  addDemoOrder,
  demoProducts,
  formatNaira,
  getIndustry,
  industries,
  industryTemplates,
  initialOrders,
  readIndustry,
  readOrders,
  saveIndustry,
  saveOrders,
  type DemoOrder,
  type Product,
} from "@/lib/demoData";

const navItems = ["Product", "Why NaijaShop", "Templates", "Pricing"];

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className={`brand ${inverse ? "brand-inverse" : ""}`}>
      <span className="brand-mark">N</span>
      <span>
        <strong>NaijaShop</strong>
        <small>commerce OS</small>
      </span>
    </Link>
  );
}

function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "dark" | "coral";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`btn btn-${variant} ${className}`}>
      {children}
    </button>
  );
}

function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "coral" | "blue" | "dark" }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function LogoStrip() {
  return (
    <div className="logo-strip">
      <span>BUILT FOR THE WAY NIGERIAN BUSINESSES MOVE</span>
      <div className="logo-row">
        <b>SOLE<span>MATE</span></b><b>LOOM<span>&LINE</span></b><b>NURU<span>SKIN</span></b><b>BAZAAR<span>HQ</span></b><b>KORA<span>HOME</span></b>
      </div>
    </div>
  );
}

function PublicNav() {
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="public-nav">
      <Brand />
      <nav className="nav-links">
        {navItems.map(item => (
          <a key={item} href={`#${item.toLowerCase().replaceAll(" ", "-")}`}>{item}</a>
        ))}
      </nav>
      <div className="nav-actions">
        <button className="nav-login" onClick={() => setLocation("/login")}>Log in</button>
        <Button onClick={() => setLocation("/register")} className="nav-cta">Start for free <ArrowUpRight size={15} /></Button>
      </div>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open menu"><Menu size={20} /></button>
      {menuOpen && <div className="mobile-menu-panel">
        {navItems.map(item => <a key={item} href={`#${item.toLowerCase().replaceAll(" ", "-")}`} onClick={() => setMenuOpen(false)}>{item}</a>)}
        <button onClick={() => setLocation("/merchant")}>Open demo workspace</button>
      </div>}
    </header>
  );
}

function HomeHero() {
  const [, setLocation] = useLocation();
  return (
    <section className="hero-section">
      <div className="hero-copy">
        <div className="eyebrow"><span className="pulse-dot" /> BUILT FOR AMBITIOUS BUSINESS OWNERS</div>
        <h1>Commerce, with<br /><em>context.</em></h1>
        <p className="hero-lede">NaijaShop brings your storefront, stock, orders, customers and next best move into one calm operating system.</p>
        <div className="hero-actions">
          <Button onClick={() => setLocation("/register")}>Build your store <ArrowUpRight size={17} /></Button>
          <Button variant="ghost" onClick={() => setLocation("/merchant")}><span className="play-icon">▶</span> Explore the demo</Button>
        </div>
        <div className="hero-proof"><ShieldCheck size={15} /> No card required <span /> <span className="avatar-stack"><i>A</i><i>F</i><i>C</i></span> Loved by 1,200+ operators</div>
      </div>
      <div className="hero-stage">
        <div className="hero-stage-note note-top"><Sparkles size={14} /> AI that knows your business</div>
        <div className="dashboard-mock hero-dashboard">
          <div className="mock-topbar"><span className="window-dots"><i /><i /><i /></span><span className="mock-url">app.naijashop.co / overview</span><span className="mock-status"><span className="pulse-dot" /> Live</span></div>
          <div className="mock-body">
            <aside className="mock-rail"><div className="mock-mini-mark">N</div><span className="rail-active"><LayoutDashboard size={13} /></span><span><Package size={13} /></span><span><ReceiptText size={13} /></span><span><Users size={13} /></span><span><BarChart3 size={13} /></span><span><Settings2 size={13} /></span></aside>
            <div className="mock-content">
              <div className="mock-heading"><div><small>MONDAY, 08 DECEMBER 2026</small><h3>Good morning, Tayo.</h3></div><div className="mock-avatar">TO</div></div>
              <div className="mock-kpis"><div><small>Revenue</small><strong>₦1.18m</strong><span className="positive"><ArrowUpRight size={11} /> 18.4%</span></div><div><small>Orders</small><strong>148</strong><span className="positive"><ArrowUpRight size={11} /> 12.8%</span></div><div><small>Avg. order value</small><strong>₦7,980</strong><span className="muted">This month</span></div></div>
              <div className="mock-lower"><div className="mock-chart"><div className="mini-title"><span>Sales performance</span><small>Last 30 days⌄</small></div><div className="bars">{[42, 55, 49, 66, 53, 70, 61, 82, 73, 92, 76, 88].map((h, i) => <i key={i} style={{ height: `${h}%` }} className={i === 9 ? "hot" : ""} />)}</div><div className="chart-labels"><span>01 Dec</span><span>08 Dec</span><span>15 Dec</span><span>Today</span></div></div><div className="mock-ai"><div className="ai-orb"><WandSparkles size={16} /></div><small>Naija AI</small><p>“Your Atlas Runner is moving 2× faster this week. Time to restock?”</p><span className="mock-action">View suggestion <ChevronRight size={13} /></span></div></div>
            </div>
          </div>
        </div>
        <div className="hero-stage-note note-bottom"><span className="mini-check"><Check size={11} /></span> Payments, stock & insights in sync</div>
      </div>
    </section>
  );
}

function FeatureBand() {
  const features = [
    { icon: Globe2, title: "A store that feels like you", text: "Launch an on-brand storefront in an afternoon, not a quarter." },
    { icon: Package, title: "Stock without spreadsheets", text: "Know what moved, what’s low and what to do next — at a glance." },
    { icon: Bot, title: "An AI that does the homework", text: "Ask about your business in plain English. Get answers grounded in your records." },
  ];
  return <section id="why-naijashop" className="feature-band"><div className="section-intro"><div className="eyebrow">ONE PLATFORM. LESS BUSYWORK.</div><h2>The operating layer<br /><em>your business deserves.</em></h2></div><div className="feature-grid">{features.map(({ icon: Icon, title, text }, i) => <article className={`feature-item feature-${i}`} key={title}><div className="feature-icon"><Icon size={19} /></div><h3>{title}</h3><p>{text}</p><a href="#product">See how it works <ArrowUpRight size={14} /></a></article>)}</div></section>;
}

function ProductSection() {
  const [, setLocation] = useLocation();
  return <section id="product" className="product-section"><div className="product-copy"><div className="eyebrow"><span className="pulse-dot" /> THE DAILY VIEW</div><h2>See the signal<br />in the noise.</h2><p>Every important number, one clear view. No more stitching together WhatsApp, bank alerts and spreadsheets to figure out how the day is going.</p><div className="product-list"><div className="product-list-item active"><span>01</span><div><strong>Know your numbers</strong><p>Actual revenue, not vanity metrics.</p></div><ChevronRight size={16} /></div><div className="product-list-item"><span>02</span><div><strong>Move faster</strong><p>Turn low stock into a next action.</p></div><ChevronRight size={16} /></div><div className="product-list-item"><span>03</span><div><strong>Stay in the loop</strong><p>Orders, people and payments in one place.</p></div><ChevronRight size={16} /></div></div><Button variant="dark" onClick={() => setLocation("/merchant")}>Open the workspace <ArrowUpRight size={16} /></Button></div><div className="product-visual"><div className="visual-sticker">LIVE<br /><span>01</span></div><div className="visual-card main-visual-card"><div className="visual-card-head"><span>Revenue</span><small>DEC 01 — 31, 2026</small></div><strong>₦1,181,000</strong><span className="visual-growth"><ArrowUpRight size={13} /> 18.4% vs last month</span><div className="large-chart"><div className="chart-grid-lines"><i /><i /><i /><i /></div><svg viewBox="0 0 520 180" preserveAspectRatio="none"><path d="M0,155 C35,148 50,145 78,154 S118,114 150,128 S190,103 215,118 S245,90 279,107 S315,80 343,91 S380,115 411,80 S456,57 477,68 S502,46 520,30" fill="none" stroke="#f05d45" strokeWidth="3" /><path d="M0,155 C35,148 50,145 78,154 S118,114 150,128 S190,103 215,118 S245,90 279,107 S315,80 343,91 S380,115 411,80 S456,57 477,68 S502,46 520,30 V180 H0Z" fill="url(#area)" opacity=".16" /><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f05d45" /><stop offset="1" stopColor="#f05d45" stopOpacity="0" /></linearGradient></defs></svg></div><div className="visual-axis"><span>01 Dec</span><span>08 Dec</span><span>15 Dec</span><span>22 Dec</span><span>31 Dec</span></div></div><div className="visual-float float-orders"><div className="float-icon green"><ShoppingBag size={15} /></div><div><small>Orders today</small><strong>24 <span>+12%</span></strong></div></div><div className="visual-float float-ai"><div className="float-icon coral"><Sparkles size={15} /></div><div><small>Naija AI says</small><strong>Restock Atlas Runner</strong></div></div></div></section>;
}

function TemplateSitePreview({ template, compact = false, mobile = false, businessName, headline, subtitle, config }: { template: (typeof industryTemplates)[number]; compact?: boolean; mobile?: boolean; businessName?: string; headline?: string; subtitle?: string; config?: StorefrontDraft }) {
  const design = template.design;
  const [ink, paper, accent, surface] = design.palette;
  const brand = businessName || template.industryName.split(/[&,]/)[0].trim();
  const title = headline || config?.heroTitle || (design.composition === "menu" ? "Good food. Good company." : design.composition === "booking" ? "Make time for yourself." : design.composition === "listing" ? "Find a place to call yours." : design.composition === "portfolio" ? "Ideas made tangible." : design.composition === "editorial" ? "Stories worth staying for." : design.composition === "catalogue" ? "Find your next favourite." : "A better way to do business.");
  const action = config?.ctaLabel || (design.composition === "booking" ? "Book an appointment" : design.composition === "listing" ? "Explore listings" : design.composition === "portfolio" ? "View selected work" : design.composition === "menu" ? "Explore the menu" : design.composition === "editorial" ? "Read the latest" : "Explore collection");
  const sectionTitle = design.composition === "booking" ? "Our services" : design.composition === "portfolio" ? "Selected projects" : design.composition === "menu" ? "From our kitchen" : design.composition === "listing" ? "Featured spaces" : design.composition === "editorial" ? "The latest stories" : "Explore the collection";
  return (
    <div className={"template-site-preview " + (compact ? "is-compact " : "") + (mobile ? "is-mobile " : "") + "composition-" + design.composition} style={{ background: surface, color: ink, fontFamily: config?.fontFamily === "serif" || (!config && design.font === "serif") ? "Georgia, serif" : config?.fontFamily === "display" || (!config && design.font === "display") ? "Arial Black, sans-serif" : "Arial, sans-serif", "--store-primary": config?.primaryColor ?? accent, "--store-accent": config?.accentColor ?? ink } as React.CSSProperties}>
      {config?.showAnnouncement !== false && <div className="site-preview-topline" style={{ background: ink, color: paper }}>{config?.announcement || "LAGOS · MADE FOR WHAT'S NEXT"} <span>ENQUIRIES OPEN</span></div>}
      <header className="site-preview-nav" style={{ borderColor: ink + "22" }}>
        <strong>{config?.logoUrl ? <img src={config.logoUrl} alt={brand} /> : brand.toUpperCase()}<i style={{ background: accent }} /></strong>
        <nav><span>Discover</span>{config?.showAbout !== false && <span>About</span>}{config?.showContact !== false && <span>Contact</span>}</nav>
        <b style={{ background: ink, color: paper }}>{design.composition === "catalogue" ? "BAG (0)" : "GET IN TOUCH"}</b>
      </header>
      <section className={"site-preview-hero hero-" + design.hero} data-hero-layout={config?.heroLayout ?? "split"} style={{ background: design.hero === "editorial" || design.hero === "banner" ? ink : paper, color: design.hero === "editorial" || design.hero === "banner" ? surface : ink }}>
        <div className="site-preview-copy">
          <small style={{ color: config?.primaryColor ?? accent }}>{template.industryName.toUpperCase()}</small>
          <h3>{title}</h3>
          <p>{subtitle || "Thoughtfully made, carefully selected and ready when you are. Discover the details that make the difference."}</p>
          <span style={{ background: config?.primaryColor ?? accent, color: ink }}>{action} ↗</span>
        </div>
        <div className={"site-preview-art art-" + design.composition} style={{ background: "linear-gradient(140deg, " + paper + ", " + accent + " 56%, " + ink + ")" }}>
          {config?.heroImageUrl ? <img src={config.heroImageUrl} alt={brand + " hero"} /> : <><div className="art-orbit" style={{ borderColor: surface + "88" }} /><div className="art-product" style={{ background: surface, color: ink }}><b>N° 01</b><span>FEATURED</span></div></>}
        </div>
      </section>
      {config?.showProducts !== false && <section className={"site-preview-content content-" + design.composition}>
        <div className="site-preview-section-heading"><small style={{ color: accent }}>CURATED FOR YOU</small><strong>{sectionTitle}</strong></div>
        <div className="site-preview-cards">
          {Array.from({ length: design.density === "dense" ? 4 : 3 }, (_, index) => (
            <article key={index} style={{ background: index === 1 ? paper : accent + "55", borderColor: ink + "12" }}>
              <div className="site-preview-card-art" style={{ background: "linear-gradient(" + (120 + index * 25) + "deg, " + accent + ", " + paper + ")" }} />
              <small>{design.composition === "booking" ? "SERVICE" : design.composition === "menu" ? "HOUSE FAVOURITE" : design.composition === "listing" ? "AVAILABLE" : "DISCOVER"}</small>
              <b>{design.composition === "booking" ? ["Consultation","Signature service","Personal session","Express"][index] : design.composition === "menu" ? ["The signature","Seasonal plate","Something sweet","House special"][index] : design.composition === "listing" ? ["The residence","Garden suite","City apartment","The penthouse"][index] : ["The essentials","New arrivals","Made for you","The edit"][index]}</b>
            </article>
          ))}
        </div>
      </section>}
      {config?.showAbout !== false && <section className="site-preview-content"><div className="site-preview-section-heading"><small style={{ color: accent }}>OUR STORY</small><strong>{config?.aboutTitle || "A little about us"}</strong></div><p>{config?.aboutBody || "Built around the things that matter to our customers."}</p></section>}
      <footer style={{ background: ink, color: surface }}><strong>{brand.toUpperCase()}</strong><span>{config?.footerNote || "Thoughtfully considered · Lagos, Nigeria"}</span></footer>
    </div>
  );
}

function TemplateLibrary() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [industryId, setIndustryId] = useState("all");
  const [group, setGroup] = useState("all");
  const [favourites, setFavourites] = useState<string[]>([]);
  const [preview, setPreview] = useState<(typeof industryTemplates)[number] | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [visibleCount, setVisibleCount] = useState(36);
  const filtered = industryTemplates.filter(template => {
    const matchesQuery = (template.name + " " + template.industryName + " " + template.style + " " + template.description).toLowerCase().includes(query.toLowerCase());
    const matchesIndustry = industryId === "all" || template.industryId === industryId;
    const matchesGroup = group === "all" || template.design.composition === group;
    return matchesQuery && matchesIndustry && matchesGroup;
  });
  const toggleFavourite = (id: string) => setFavourites(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const chooseTemplate = (template: (typeof industryTemplates)[number]) => {
    saveIndustry(template.industryId);
    setLocation("/merchant?template=" + encodeURIComponent(template.id));
  };
  return <div className="template-library-page"><PublicNav /><main className="template-library-main">
    <div className="library-hero"><div><span className="eyebrow"><Sparkles size={12} /> TEMPLATE MARKETPLACE</span><h1>A real starting point<br /><em>for every business.</em></h1><p>Browse complete website directions, not colour-swapped wireframes. Choose a business type, preview a real page composition and start with a design built around the way that business works.</p></div><div className="library-count"><strong>{industries.length - 1}+</strong><span>business types<br />{industryTemplates.length.toLocaleString()} website starting points</span></div></div>
    <div className="library-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={e => { setQuery(e.target.value); setVisibleCount(36); }} placeholder="Search a business, industry or design" /></div><select value={industryId} onChange={e => { setIndustryId(e.target.value); setVisibleCount(36); }}><option value="all">All business types</option>{industries.filter(industry => industry.id !== "other").map(industry => <option key={industry.id} value={industry.id}>{industry.name}</option>)}</select><select value={group} onChange={e => { setGroup(e.target.value); setVisibleCount(36); }}><option value="all">All design layouts</option>{["catalogue","portfolio","booking","editorial","bento","menu","listing","service"].map(item => <option key={item} value={item}>{item[0].toUpperCase()+item.slice(1)}</option>)}</select><span className="library-results">{filtered.length.toLocaleString()} designs</span></div>
    <div className="template-library-grid">{filtered.slice(0, visibleCount).map(template => <article className="library-card" key={template.id}>
      <div className="library-card-art real-template-art"><TemplateSitePreview template={template} compact /><button className="favourite-btn" onClick={() => toggleFavourite(template.id)} aria-label="Favourite template">{favourites.includes(template.id) ? "★" : "☆"}</button><button className="preview-template-btn" onClick={() => { setDevice("desktop"); setPreview(template); }}><Eye size={13} /> Live preview</button></div>
      <div className="library-card-meta"><div><span>{template.industryName}</span><h3>{template.name}</h3></div><Pill tone={template.featured ? "coral" : "neutral"}>{template.style}</Pill></div>
      <p>{template.description}</p>
      <div className="library-card-actions"><button onClick={() => { setDevice("desktop"); setPreview(template); }}>Preview website <ChevronRight size={13} /></button><button onClick={() => chooseTemplate(template)}>Use this design <ArrowUpRight size={13} /></button></div>
    </article>)}</div>
    {filtered.length > visibleCount && <div className="library-more"><span>Showing {visibleCount} of {filtered.length.toLocaleString()} designs.</span><Button variant="secondary" onClick={() => setVisibleCount(value => value + 36)}>Load more designs</Button></div>}
    {filtered.length === 0 && <div className="empty-state">No designs match that search. Try another business type or style.</div>}
  </main>
  {preview && <div className="template-modal" onClick={() => setPreview(null)}><div className="template-modal-card real-template-modal" onClick={event => event.stopPropagation()}>
    <button className="drawer-close" onClick={() => setPreview(null)}><X size={17} /></button>
    <div className="modal-preview-art real-modal-preview"><div className={"template-device-frame " + device}><TemplateSitePreview template={preview} mobile={device === "mobile"} /></div></div>
    <div className="template-modal-copy"><span className="eyebrow">{preview.industryName} / {preview.style}</span><h2>{preview.name}</h2><p>{preview.description}</p><div className="template-device-switch"><button className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")}><MonitorIcon /> Desktop</button><button className={device === "mobile" ? "active" : ""} onClick={() => setDevice("mobile")}><PhoneIcon /> Mobile</button></div><div className="modal-layout-note"><LayoutDashboard size={14} /> {preview.layout} <span /> {preview.design.sections.length} planned page sections</div><div className="template-section-chips">{preview.design.sections.map(section => <span key={section}>{section}</span>)}</div><Button variant="coral" onClick={() => chooseTemplate(preview)}>Use this design <ArrowUpRight size={15} /></Button></div>
  </div></div>}</div>;
}
function TemplatesSection() {
  const [, setLocation] = useLocation();
  const templates = [{ name: "SoleMate", type: "Footwear", image: "/assets/solemate-sneaker.webp", color: "#292823" }, { name: "Loom & Line", type: "Clothing", image: "/assets/loom-editorial.jpg", color: "#dfe9e2" }, { name: "Nuru Skin", type: "Beauty", image: "/assets/nuru-skincare.jpeg", color: "#e8ddd2" }];
  return <section id="templates" className="templates-section"><div className="section-head"><div><div className="eyebrow">START WITH A STRONG POINT OF VIEW</div><h2>Templates with<br /><em>somewhere to go.</em></h2></div><Button variant="ghost" onClick={() => setLocation("/templates")}>Browse all templates <ArrowUpRight size={15} /></Button></div><div className="template-grid">{templates.map(t => <button className="template-card" key={t.name} onClick={() => setLocation("/store/solemate")}><div className="template-image" style={{ background: t.color }}><img src={t.image} alt={t.name} /><span className="template-arrow"><ArrowUpRight size={15} /></span></div><div className="template-meta"><span>{t.type}</span><strong>{t.name}</strong></div></button>)}</div></section>;
}

function PricingSection() {
  const [, setLocation] = useLocation();
  const plansQuery = trpc.billing.plans.useQuery();
  const plans = plansQuery.data ?? [];
  return <section id="pricing" className="pricing-section">
    {plansQuery.error && <p className="form-error" role="alert">Could not load current plans: {plansQuery.error.message} <button type="button" onClick={() => void plansQuery.refetch()}>Retry</button></p>}
  <div className="section-head"><div><div className="eyebrow">SIMPLE TO START. ROOM TO GROW.</div><h2>Pick your pace.</h2></div><p>Every plan gives you the fundamentals. Upgrade when your ambition needs more runway.</p></div>
    {plansQuery.isLoading ? <div className="empty-state">Loading current plans…</div> : <div className="pricing-grid">{plans.map(plan => <div className={`price-card ${plan.code === "GROWTH" ? "featured" : ""}`} key={plan.code}>{plan.code === "GROWTH" && <span className="popular">MOST POPULAR</span>}<div className="price-top"><span>{plan.name}</span><span className="price-desc">{plan.description}</span></div><div className="price-number">{formatNaira(Number(plan.monthlyPrice))}<small>{Number(plan.monthlyPrice) > 0 ? "/ month" : "forever"}</small></div><Button variant={plan.code === "GROWTH" ? "coral" : "secondary"} onClick={() => setLocation("/onboarding")} className="full-btn">Start with {plan.name.toLowerCase()}</Button><div className="price-feature-list">{plan.features.map(feature => <span key={feature}><Check size={14} /> {feature}</span>)}</div></div>)}</div>}
  </section>;
}
function HomeFooter() {
  const [, setLocation] = useLocation();
  return <footer className="public-footer"><div className="footer-main"><div><Brand inverse /><p>Commerce, with context.<br />Made for the businesses shaping what’s next.</p></div><div className="footer-links"><div><small>PRODUCT</small><a href="#product">Overview</a><a onClick={() => setLocation("/templates")}>Templates</a><a onClick={() => setLocation("/pricing")}>Pricing</a></div><div><small>COMPANY</small><a href="#why-naijashop">Why NaijaShop</a><a onClick={() => setLocation("/onboarding")}>Assisted setup</a><a href="mailto:hello@naijashop.demo">Contact</a></div><div><small>DEMO</small><a onClick={() => setLocation("/merchant")}>Merchant workspace</a><a onClick={() => setLocation("/store/solemate")}>Customer storefront</a><a onClick={() => setLocation("/admin")}>Super-admin</a></div></div></div><div className="footer-bottom"><span>© 2026 NaijaShop Systems</span><span>Built for Lagos. Ready for everywhere.</span><span>Privacy · Terms</span></div></footer>;
}

export function PublicSite() {
  return <div className="public-site"><PublicNav /><main><HomeHero /><LogoStrip /><FeatureBand /><ProductSection /><TemplatesSection /><PricingSection /><section className="cta-band"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Build the business<br /><em>you keep imagining.</em></h2></div><Link href="/onboarding" className="btn btn-dark">Start for free <ArrowUpRight size={17} /></Link></section></main><HomeFooter /></div>;
}

function WorkspaceRail({ active, onChange, userName, businessName }: { active: string; onChange: (value: string) => void; userName?: string | null; businessName?: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const groups = [{ label: "WORKSPACE", items: [["Overview", LayoutDashboard], ["Storefront", Store], ["Industry tools", Sparkles], ["Products", Package], ["Orders", ReceiptText], ["Customers", Users], ["Team", UserPlus], ["Media", Image] ] as const }, { label: "GROW", items: [["Analytics", BarChart3], ["WhatsApp", MessageCircle], ["AI assistant", Bot]] as const }, { label: "MANAGE", items: [["Billing", CreditCard], ["Payments", WalletCards], ["Support", LifeBuoy], ["Account", Users], ["Settings", Settings2]] as const }];
  return <aside className={`workspace-rail ${collapsed ? "rail-collapsed" : ""}`}><div className="rail-brand"><Brand /><button className="rail-collapse" aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} onClick={() => setCollapsed(!collapsed)}><ChevronDown size={14} /></button></div>{groups.map(group => <div className="rail-group" key={group.label}><small>{group.label}</small>{group.items.map(([name, Icon]) => <button key={name} className={active === name ? "active" : ""} onClick={() => onChange(name)}><Icon size={16} /><span>{name}</span>{name === "WhatsApp" && <i className="rail-badge">2</i>}</button>)}</div>)}<div className="rail-bottom"><button className="help-card" onClick={() => onChange("Support")}><CircleHelp size={16} /><div><strong>Need a hand?</strong><span>Open support centre</span></div><ChevronRight size={14} /></button><div className="workspace-user"><div className="user-avatar">{(userName || "U").split(" ").map(part => part[0]).join("").slice(0,2).toUpperCase()}</div><div><strong>{userName || "Account"}</strong><span>Workspace · {businessName || "No business selected"}</span></div><MoreHorizontal size={16} /></div></div></aside>;
}

function WorkspaceTopbar({ title, onMobileMenu, storeHref, businessName, businesses, activeBusinessId, onBusinessChange, userName, businessId, onNavigate }: { title: string; onMobileMenu: () => void; storeHref?: string; businessName?: string; businesses: Array<{ id: number; name: string }>; activeBusinessId?: number; onBusinessChange: (id: number) => void; userName?: string | null; businessId?: number; onNavigate: (section: string) => void }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const search = trpc.workspace.search.useQuery({ businessId: businessId ?? 0, query: searchText.trim() }, { enabled: Boolean(businessId && searchOpen && searchText.trim().length >= 2) });
  const notifications = trpc.workspace.notifications.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId), refetchInterval: 30000 });
  const utils = trpc.useUtils();
  const markRead = trpc.workspace.markRead.useMutation({ onSuccess: async () => { if (businessId) await utils.workspace.notifications.invalidate({ businessId }); } });
  const markAllRead = trpc.workspace.markAllRead.useMutation({ onSuccess: async () => { if (businessId) await utils.workspace.notifications.invalidate({ businessId }); } });
  const unread = notifications.data?.filter(item => !item.readAt).length ?? 0;
  return <header className="workspace-topbar"><button className="workspace-mobile-trigger" onClick={onMobileMenu}><Menu size={19} /></button><div><nav aria-label="Breadcrumb" className="workspace-breadcrumbs"><ol><li>NaijaShop</li><li>{businessName || "Workspace"}</li><li aria-current="page">{title}</li></ol></nav><h1>{title}</h1></div><div className="topbar-actions"><select aria-label="Switch business workspace" className="business-switcher" value={activeBusinessId ?? ""} disabled={businesses.length < 2} onChange={event => onBusinessChange(Number(event.target.value))}><option value="" disabled>Select business</option>{businesses.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="icon-btn" aria-label="Search workspace" onClick={() => { setSearchOpen(!searchOpen); setNotificationsOpen(false); }}><Search size={17} /></button><button className="icon-btn notification" aria-label={unread ? `${unread} unread notifications` : "Notifications"} onClick={() => { setNotificationsOpen(!notificationsOpen); setSearchOpen(false); }}><Bell size={17} />{unread > 0 && <i />}</button><Link className="view-store-btn" href={storeHref || "/merchant"}><Eye size={15} /> View store</Link><div className="user-avatar">{(userName || "U").split(" ").map(part => part[0]).join("").slice(0,2).toUpperCase()}</div></div>
    {searchOpen && <div className="workspace-popover search-popover"><div className="workspace-popover-head"><strong>Search this business</strong><button onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={15}/></button></div><input autoFocus value={searchText} onChange={event => setSearchText(event.target.value)} placeholder="Products, orders or customers…" />{searchText.trim().length < 2 ? <p>Enter at least two characters.</p> : search.isLoading ? <p>Searching…</p> : search.error ? <p>{search.error.message}</p> : search.data?.length ? search.data.map(item => <button className="workspace-search-result" key={item.type + item.id} onClick={() => { onNavigate(item.type === "Product" ? "Products" : item.type === "Order" ? "Orders" : "Customers"); setSearchOpen(false); setSearchText(""); }}><span><small>{item.type}</small><strong>{item.title}</strong><em>{item.detail}</em></span><ChevronRight size={15}/></button>) : <p>No matching records found.</p>}</div>}
    {notificationsOpen && <div className="workspace-popover notifications-popover"><div className="workspace-popover-head"><strong>Notifications {unread > 0 ? `(${unread} new)` : ""}</strong><button disabled={!unread || markAllRead.isPending} onClick={() => businessId && markAllRead.mutate({ businessId })}>Mark all read</button></div>{notifications.isLoading ? <p>Loading notifications…</p> : notifications.error ? <p role="alert">Could not load notifications: {notifications.error.message}</p> : notifications.data?.length ? notifications.data.map(item => <button className={`workspace-notification ${item.readAt ? "" : "unread"}`} key={item.id} onClick={() => { if (businessId && !item.readAt) markRead.mutate({ businessId, notificationId: item.id }); onNavigate("Orders"); setNotificationsOpen(false); }}><strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.createdAt).toLocaleString("en-NG")}</small></button>) : <p>You are all caught up. New order activity will appear here.</p>}</div>}
  </header>;
}

function MetricCard({ label, value, change, note, tone = "default" }: { label: string; value: string; change?: string; note?: string; tone?: "default" | "green" | "coral" }) {
  return <div className={`metric-card metric-${tone}`}><div className="metric-label"><span>{label}</span><MoreHorizontal size={15} /></div><strong>{value}</strong>{change ? <span className="metric-change"><ArrowUpRight size={12} /> {change}</span> : <span className="metric-note">{note}</span>}</div>;
}

function SalesChart() {
  return <div className="panel sales-panel"><div className="panel-heading"><div><small className="eyebrow">THIS MONTH</small><h3>Sales performance</h3></div><span className="select-btn">Last 30 days</span></div><div className="sales-chart"><div className="chart-y"><span>₦1.2m</span><span>₦800k</span><span>₦400k</span><span>₦0</span></div><div className="sales-chart-main"><div className="sales-lines"><i /><i /><i /><i /></div><svg viewBox="0 0 700 220" preserveAspectRatio="none"><path d="M0,190 C35,178 60,188 90,165 S140,132 174,148 S220,115 247,131 S289,84 323,111 S359,72 390,95 S435,138 467,86 S512,69 542,76 S585,62 610,37 S660,54 700,22" fill="none" stroke="#f05d45" strokeWidth="3" /><path d="M0,190 C35,178 60,188 90,165 S140,132 174,148 S220,115 247,131 S289,84 323,111 S359,72 390,95 S435,138 467,86 S512,69 542,76 S585,62 610,37 S660,54 700,22 V220 H0Z" fill="url(#salesArea)" opacity=".12" /><defs><linearGradient id="salesArea" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f05d45" /><stop offset="1" stopColor="#f05d45" stopOpacity="0" /></linearGradient></defs></svg><div className="sales-axis"><span>01 Dec</span><span>08 Dec</span><span>15 Dec</span><span>22 Dec</span><span>31 Dec</span></div></div></div></div>;
}

function OrdersPanel({ orders, onFulfill, onChange }: { orders: DemoOrder[]; onFulfill: (id: string) => void; onChange: (name: string) => void }) {
  return <div className="panel orders-panel"><div className="panel-heading"><div><small className="eyebrow">OPERATIONS</small><h3>Recent orders</h3></div><button className="text-btn" onClick={() => onChange("Orders")}>View all <ArrowUpRight size={14} /></button></div><div className="orders-table"><div className="order-row table-head"><span>ORDER</span><span>CUSTOMER</span><span>ITEM</span><span>AMOUNT</span><span>STATUS</span><span /></div>{orders.slice(0, 4).map(order => <div className="order-row" key={order.id}><span className="order-id">{order.id}<small>{order.channel} · {order.time}</small></span><span>{order.customer}</span><span>{order.item}</span><strong>{formatNaira(order.amount)}</strong><button className={`status status-${order.status.toLowerCase()}`} onClick={() => order.status === "Paid" && onFulfill(order.id)}>{order.status === "Paid" ? <><span className="status-dot" /> Paid · click to process</> : <><span className="status-dot" /> {order.status}</>}</button><span className="row-more" aria-hidden="true"><MoreHorizontal size={16} /></span></div>)}</div></div>;
}

function OverviewView({ onChange, businessId }: { onChange: (name: string) => void; businessId?: number }) {
  const ordersQuery = trpc.orders.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const productsQuery = trpc.products.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const customersQuery = trpc.customers.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const [demoOrders, setDemoOrders] = useState(readOrders());
  const handleFulfill = (id: string) => { const next = demoOrders.map(order => order.id === id ? { ...order, status: "Processing" as const, time: "Just now" } : order); setDemoOrders(next); saveOrders(next); };
  if (businessId && (ordersQuery.isLoading || productsQuery.isLoading || customersQuery.isLoading)) return <div className="panel empty-state" role="status">Loading your business overview…</div>;
  const overviewError = ordersQuery.error || productsQuery.error || customersQuery.error;
  if (businessId && overviewError) return <div className="panel empty-state" role="alert"><strong>We couldn’t load your business overview.</strong><p>{overviewError.message}</p><Button onClick={() => void Promise.all([ordersQuery.refetch(), productsQuery.refetch(), customersQuery.refetch()])}>Try again</Button></div>;
  if (businessId) {
    const orders = ordersQuery.data ?? [], products = productsQuery.data ?? [], customers = customersQuery.data ?? [];
    const paidRevenue = orders.filter(order => order.paymentStatus === "paid").reduce((sum, order) => sum + Number(order.total), 0);
    const lowStock = products.filter(product => product.stockQuantity > 0 && product.stockQuantity < 10);
    return <div className="overview-view">
      <div className="welcome-line"><div><span className="eyebrow">YOUR BUSINESS / SAVED RECORDS</span><h2>Welcome back.</h2><p>These figures come from your business database.</p></div><Button variant="coral" onClick={() => onChange("Products")}><Package size={15} /> Manage products</Button></div>
      <div className="metrics-grid"><MetricCard label="Paid revenue" value={formatNaira(paidRevenue)} note="Only orders marked paid" tone="coral" /><MetricCard label="Orders" value={String(orders.length)} note="Recorded orders" tone="green" /><MetricCard label="Products" value={String(products.length)} note="Saved catalogue" /><MetricCard label="Customers" value={String(customers.length)} note="Saved contacts" /></div>
      <div className="overview-grid">
        <div className="panel setup-checklist"><div className="panel-heading"><div><small className="eyebrow">GETTING STARTED</small><h3>Set up your workspace</h3></div><Pill tone={products.length ? "green" : "coral"}>{products.length ? "In progress" : "Start here"}</Pill></div><div className="setup-checklist-grid"><button onClick={() => onChange("Products")}><span className={products.length ? "setup-done" : ""}>{products.length ? "✓" : "1"}</span><strong>Add your products</strong><small>{products.length ? `${products.length} saved in catalogue` : "Create your first product"}</small></button><button onClick={() => onChange("Storefront")}><span>2</span><strong>Customize your website</strong><small>Choose a look and publish your store</small></button><button onClick={() => onChange("Payments")}><span>3</span><strong>Set up payments</strong><small>Connect how customers pay you</small></button><button onClick={() => onChange("Team")}><span>4</span><strong>Invite your team</strong><small>Give staff the right access</small></button></div></div><div className="panel next-panel"><div className="panel-heading"><div><small className="eyebrow">STOCK WATCH</small><h3>Needs attention</h3></div><Package size={16} /></div>
          {lowStock.length ? lowStock.slice(0,5).map(product => <div className="next-item" key={product.id}><div className="next-icon coral"><Package size={16} /></div><div><strong>{product.name}</strong><p>{product.stockQuantity} units remaining.</p><button onClick={() => onChange("Products")}>Review catalogue <ArrowUpRight size={13} /></button></div></div>) : <div className="empty-state">No low-stock products in your saved catalogue.</div>}
        </div>
        <div className="panel next-panel"><div className="panel-heading"><div><small className="eyebrow">RECENT ACTIVITY</small><h3>Latest orders</h3></div><ReceiptText size={16} /></div>
          {orders.slice(0,5).map(order => <div className="next-item" key={order.id}><div className="next-icon blue"><ReceiptText size={16} /></div><div><strong>{order.orderNumber}</strong><p>{formatNaira(Number(order.total))} · {order.status}</p></div></div>)}
          {!orders.length && <div className="empty-state">New orders will appear here once recorded.</div>}
        </div>
      </div>
    </div>;
  }
  return <div className="overview-view"><div className="welcome-line"><div><span className="eyebrow">DEMO WORKSPACE</span><h2>Good morning, Tayo <span>✦</span></h2><p>You're exploring seeded SoleMate sample data.</p></div><Button variant="coral" onClick={() => onChange("AI assistant")}><Sparkles size={15} /> Ask Naija AI</Button></div><div className="metrics-grid"><MetricCard label="Revenue" value="₦1.18m" change="18.4% vs last month" tone="coral" /><MetricCard label="Orders" value="148" change="12.8% vs last month" tone="green" /><MetricCard label="Products sold" value="326" change="24.6% vs last month" /><MetricCard label="Est. gross profit" value="₦432k" note="Estimate · 36.6% margin" /></div><div className="overview-grid"><SalesChart /><div className="panel next-panel"><div className="panel-heading"><div><small className="eyebrow">YOUR NEXT MOVES</small><h3>Worth a look</h3></div><Sparkles size={16} className="coral-icon" /></div><div className="next-item"><div className="next-icon coral"><Package size={16} /></div><div><strong>Restock 2 products</strong><p>Transit Sock Pack is down to 2 units.</p><button onClick={() => onChange("Products")}>Review stock <ArrowUpRight size={13} /></button></div></div><div className="next-item"><div className="next-icon green"><MessageCircle size={16} /></div><div><strong>2 WhatsApp replies waiting</strong><p>Customers are asking about delivery.</p><button onClick={() => onChange("WhatsApp")}>Open inbox <ArrowUpRight size={13} /></button></div></div><div className="next-item"><div className="next-icon blue"><Tag size={16} /></div><div><strong>Turn browsers into buyers</strong><p>Your weekend edit has 24 saves.</p><button onClick={() => onChange("AI assistant")}>Draft a message <ArrowUpRight size={13} /></button></div></div></div></div><OrdersPanel orders={demoOrders} onFulfill={handleFulfill} onChange={onChange} /></div>;
}
function ProductsView({ businessId }: { businessId?: number }) {
  const query = trpc.products.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const categoriesQuery = trpc.categories.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [demoItems, setDemoItems] = useState(demoProducts);
  const [search, setSearch] = useState("");
  const [categoryToManage, setCategoryToManage] = useState("");
  const [renamedCategory, setRenamedCategory] = useState("");
  const [open, setOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [weightGrams, setWeightGrams] = useState("500");
  const [optionsText, setOptionsText] = useState("");
  const [imagesText, setImagesText] = useState("");
  const [description, setDescription] = useState("");
  const [productStatus, setProductStatus] = useState<"active" | "draft" | "archived">("active");
  const [adjustProductId, setAdjustProductId] = useState<number | null>(null);
  const [stockChange, setStockChange] = useState("1");
  const [stockReason, setStockReason] = useState("");
  const [error, setError] = useState("");
  const create = trpc.products.create.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.products.list.invalidate({ businessId }), utils.categories.list.invalidate({ businessId })]);
      setOpen(false); setEditingProductId(null); setName(""); setSku(""); setCategory(""); setPrice(""); setStock("0"); setWeightGrams("500"); setOptionsText(""); setImagesText(""); setDescription(""); setProductStatus("active"); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const updateProduct = trpc.products.update.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.products.list.invalidate({ businessId }), utils.categories.list.invalidate({ businessId })]);
      setOpen(false); setEditingProductId(null); setName(""); setSku(""); setCategory(""); setPrice("");
      setStock("0"); setWeightGrams("500"); setOptionsText(""); setImagesText(""); setDescription("");
      setProductStatus("active"); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const renameCategory = trpc.categories.rename.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.categories.list.invalidate({ businessId }), utils.products.list.invalidate({ businessId })]);
      setCategoryToManage(""); setRenamedCategory(""); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const removeCategory = trpc.categories.remove.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.categories.list.invalidate({ businessId }), utils.products.list.invalidate({ businessId })]);
      setCategoryToManage(""); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const uploadProductImage = trpc.products.uploadImage.useMutation({
    onSuccess: result => setImagesText(current => [...current.split("\n").map(value => value.trim()).filter(Boolean), result.url].join("\n")),
    onError: mutationError => setError(mutationError.message),
  });
  const deleteProduct = trpc.products.remove.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.products.list.invalidate({ businessId }), utils.categories.list.invalidate({ businessId }), utils.inventory.history.invalidate({ businessId })]);
      setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const archiveProduct = trpc.products.archive.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([utils.products.list.invalidate({ businessId }), utils.categories.list.invalidate({ businessId })]);
      setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const adjustStock = trpc.inventory.adjustStock.useMutation({
    onSuccess: async () => {
      if (businessId) await Promise.all([
        utils.products.list.invalidate({ businessId }),
        utils.inventory.history.invalidate({ businessId }),
      ]);
      setAdjustProductId(null); setStockChange("1"); setStockReason(""); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const submitStockAdjustment = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId || adjustProductId === null) return;
    adjustStock.mutate({ businessId, productId: adjustProductId, quantityChange: Number(stockChange), note: stockReason.trim() });
  };
  const stored: Product[] = (query.data ?? []).map(item => ({
    id: String(item.id), name: item.name, category: item.category ?? "Uncategorised",
    price: Number(item.price), stock: item.stockQuantity, image: item.images[0] ?? "",
    accent: "#f1ede8", status: item.status === "archived" ? "Archived" : item.status === "draft" ? "Draft" : item.stockQuantity <= 0 ? "Out of stock" : item.stockQuantity < 10 ? "Low stock" : "In stock",
    sku: item.sku ?? "—",
  }));
  const items = businessId ? stored : demoItems;
  const filtered = items.filter(item => item.name.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase()));
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId) return;
    const options = optionsText.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
      const separator = line.indexOf(":");
      if (separator < 1) return null;
      return { name: line.slice(0, separator).trim(), values: line.slice(separator + 1).split(",").map(value => value.trim()).filter(Boolean) };
    });
    if (options.some(option => !option || !option.name || !option.values.length)) {
      setError("Enter product options one per line, for example: Size: 40, 41, 42.");
      return;
    }
    const validOptions = options.filter((option): option is { name: string; values: string[] } => option !== null);
    const images = imagesText.split("\n").map(value => value.trim()).filter(Boolean);
    if (images.some(value => { try { const url = new URL(value); return url.protocol !== "https:" && url.protocol !== "http:"; } catch { return true; } })) {
      setError("Enter one valid image URL per line.");
      return;
    }
    const payload = { businessId, name: name.trim(), sku: sku.trim() || null, category: category.trim() || null, description: description.trim() || null, price: Number(price), stockQuantity: Number(stock), weightGrams: Number(weightGrams), options: validOptions, images, status: productStatus };
    if (editingProductId !== null) updateProduct.mutate({ ...payload, productId: editingProductId });
    else create.mutate({ ...payload, sku: payload.sku ?? undefined, category: payload.category ?? undefined, description: payload.description ?? undefined });
  };
  const addDemo = () => setDemoItems(current => [...current, { ...demoProducts[0], id: "draft-" + current.length, name: "New product draft", sku: "DRAFT-" + current.length }]);

  return <div className="subview">
    {(query.error || categoriesQuery.error) && <p className="form-error" role="alert">Could not load catalogue data: {(query.error || categoriesQuery.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([query.refetch(), categoriesQuery.refetch()])}>Retry</Button></p>}
    
    <div className="subview-head"><div><span className="eyebrow">CATALOGUE</span><h2>Products</h2><p>Keep your catalogue clean, current and ready to sell.</p></div>
      <Button variant="coral" onClick={() => businessId ? setOpen(value => !value) : addDemo()}><Plus size={15} /> Add product</Button>
    </div>
    {open && <form className="panel inline-create-form" onSubmit={submit}>
      <div className="panel-heading"><div><small className="eyebrow">CATALOGUE EDITOR</small><h3>{editingProductId !== null ? "Edit product" : "Add a product"}</h3></div></div>
      <label>Product name<input required maxLength={180} value={name} onChange={event => setName(event.target.value)} /></label>
      <label>SKU<input maxLength={80} value={sku} onChange={event => setSku(event.target.value)} /></label>
      <label>Category<input list="naijashop-product-categories" maxLength={120} value={category} onChange={event => setCategory(event.target.value)} /><datalist id="naijashop-product-categories">{(categoriesQuery.data ?? []).map(value => <option key={value} value={value} />)}</datalist></label>
      <label>Description<textarea rows={3} maxLength={10000} value={description} onChange={event => setDescription(event.target.value)} /></label>
      <label>Price (₦)<input type="number" min="0" step="0.01" required value={price} onChange={event => setPrice(event.target.value)} /></label>
      <label>Opening stock<input type="number" min="0" step="1" required value={stock} onChange={event => setStock(event.target.value)} /></label>
      <label>Shipping weight<select value={weightGrams} onChange={event => setWeightGrams(event.target.value)}>{Array.from({ length: 39 }, (_, index) => 100 + index * 50).map(weight => <option key={weight} value={weight}>{weight} g</option>)}</select><small className="form-hint">Packaged weight per unit, used for courier quotes.</small></label>
      <label>Product options<textarea rows={3} value={optionsText} onChange={event => setOptionsText(event.target.value)} placeholder={"Size: 40, 41, 42\nColor: Onyx, Bone"} /></label>
      <label>Upload product images<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={uploadProductImage.isPending} onChange={async event => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = "";
        for (const file of files) {
          if (file.size > 5 * 1024 * 1024) { setError(file.name + " is larger than 5 MB."); continue; }
          if (!businessId) continue;
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image."));
            reader.onerror = () => reject(new Error("Could not read image."));
            reader.readAsDataURL(file);
          }).catch(error => { setError(error instanceof Error ? error.message : "Could not read image."); return ""; });
          if (!dataUrl) continue;
          const contentType = file.type as "image/jpeg" | "image/png" | "image/webp" | "image/avif";
          if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) { setError("Use a JPEG, PNG, WebP or AVIF image."); continue; }
          uploadProductImage.mutate({ businessId, fileName: file.name, contentType, dataBase64: dataUrl });
        }
      }} /><small className="form-hint">{uploadProductImage.isPending ? "Uploading image…" : "JPEG, PNG, WebP or AVIF · up to 5 MB each. Upload requires configured R2 storage."}</small></label>
      <label>Product image URLs<textarea rows={2} value={imagesText} onChange={event => setImagesText(event.target.value)} placeholder={"https://… (one image URL per line)"} /></label>
      <label>Publication status<select value={productStatus} onChange={event => setProductStatus(event.target.value as "active" | "draft" | "archived")}><option value="active">Active — visible in storefront</option><option value="draft">Draft — hidden from storefront</option>{editingProductId !== null && <option value="archived">Archived — hidden from storefront</option>}</select></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button type="submit" variant="coral" disabled={create.isPending || updateProduct.isPending}>{create.isPending || updateProduct.isPending ? "Saving…" : editingProductId !== null ? "Save product changes" : "Save product"}</Button><Button type="button" variant="ghost" onClick={() => { setOpen(false); setEditingProductId(null); setError(""); }}>Cancel</Button></div>
    </form>}
    <div className="subview-stats"><div><span>Total products</span><strong>{items.length}</strong></div><div><span>Low stock</span><strong className="coral-text">{items.filter(item => item.status === "Low stock").length}</strong></div><div><span>Catalog value</span><strong>{formatNaira(items.reduce((sum, item) => sum + item.price * item.stock, 0))}</strong></div><div><span>Data source</span><strong>{businessId ? "Database" : "Demo"}</strong></div></div>
    <div className="toolbar"><div className="search-field"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search products" /></div></div>
    {businessId && (categoriesQuery.data?.length ?? 0) > 0 && <div className="panel inline-create-form">
      <div className="panel-heading"><div><small className="eyebrow">CATALOGUE ORGANISATION</small><h3>Manage categories</h3></div></div>
      <label>Existing category<select value={categoryToManage} onChange={event => { setCategoryToManage(event.target.value); setRenamedCategory(event.target.value); }}><option value="">Choose a category</option>{categoriesQuery.data?.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Rename category<input maxLength={120} value={renamedCategory} onChange={event => setRenamedCategory(event.target.value)} disabled={!categoryToManage} /></label>
      <div className="form-actions"><Button variant="coral" disabled={!categoryToManage || !renamedCategory.trim() || renamedCategory.trim() === categoryToManage || renameCategory.isPending} onClick={() => renameCategory.mutate({ businessId, currentName: categoryToManage, newName: renamedCategory.trim() })}>{renameCategory.isPending ? "Saving…" : "Rename category"}</Button><Button variant="ghost" disabled={!categoryToManage || removeCategory.isPending} onClick={() => { if (window.confirm("Remove this category from all its products? The products themselves will not be deleted.")) removeCategory.mutate({ businessId, name: categoryToManage }); }}>{removeCategory.isPending ? "Removing…" : "Remove category"}</Button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>}
    {adjustProductId !== null && <form className="panel inline-create-form stock-adjust-form" onSubmit={submitStockAdjustment}>
      <strong>Adjust stock</strong>
      <label>Quantity change<input type="number" step="1" min="-100000000" max="100000000" required value={stockChange} onChange={event => setStockChange(event.target.value)} /></label>
      <label>Reason<input required minLength={3} maxLength={500} value={stockReason} onChange={event => setStockReason(event.target.value)} placeholder="e.g. New stock received or damaged items" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button type="submit" variant="coral" disabled={adjustStock.isPending || !Number.isInteger(Number(stockChange)) || Number(stockChange) === 0 || stockReason.trim().length < 3}>{adjustStock.isPending ? "Saving…" : "Save adjustment"}</Button><Button type="button" variant="ghost" onClick={() => { setAdjustProductId(null); setError(""); }}>Cancel</Button></div>
    </form>}
    <div className="product-table panel">
      <div className="product-table-head"><span>PRODUCT</span><span>SKU</span><span>PRICE</span><span>STOCK</span><span>STATUS</span><span /></div>
      {query.isLoading && businessId ? <div className="empty-state">Loading products…</div> : filtered.map(item => <div className="product-row" key={item.id}>
        <div className="product-name-cell"><div className="table-product-image" style={{ background: item.accent }}>{item.image ? <img src={item.image} alt={item.name} loading="lazy" /> : <Package size={20} aria-label="No product image" />}</div><div><strong>{item.name}</strong><span>{item.category}</span></div></div>
        <span className="mono">{item.sku}</span><strong>{formatNaira(item.price)}</strong><span className={item.stock < 10 ? "coral-text" : ""}>{item.stock} units</span>
        <Pill tone={item.status === "In stock" ? "green" : "coral"}>{item.status}</Pill>{businessId ? <div className="product-row-actions"><button className="text-btn" onClick={() => { const product = query.data?.find(value => value.id === Number(item.id)); if (!product) return; setEditingProductId(product.id); setName(product.name); setSku(product.sku ?? ""); setCategory(product.category ?? ""); setDescription(product.description ?? ""); setPrice(String(Number(product.price))); setStock(String(product.stockQuantity)); setWeightGrams(String(product.weightGrams)); setOptionsText(product.options.map(option => option.name + ": " + option.values.join(", ")).join("\n")); setImagesText(product.images.join("\n")); setProductStatus(product.status as "active" | "draft" | "archived"); setOpen(true); setError(""); }}>Edit</button><button className="text-btn" onClick={() => { setAdjustProductId(Number(item.id)); setStockChange("1"); setStockReason(""); setError(""); }}>Adjust stock</button>{item.status !== "Archived" && <button className="text-btn" disabled={archiveProduct.isPending} onClick={() => { const productId = Number(item.id); if (window.confirm("Archive this product? It will be hidden from your storefront, while existing order and stock history are preserved.")) archiveProduct.mutate({ businessId: businessId!, productId }); }}>Archive</button>}<button className="text-btn" disabled={deleteProduct.isPending} onClick={() => { const productId = Number(item.id); if (window.confirm("Permanently delete this product? Existing order and inventory records will keep their saved product details, but will no longer link to this product.")) deleteProduct.mutate({ businessId: businessId!, productId }); }}>Delete</button></div> : <span className="row-more" aria-hidden="true"><MoreHorizontal size={16} /></span>}
      </div>)}
      {businessId && !query.isLoading && filtered.length === 0 && <div className="empty-state">No products yet. Add the first product to your saved catalogue.</div>}
    </div>
  </div>;
}

function ShippingControls({ businessId, order }: { businessId: number; order: { id: number; fulfillmentMethod: string; paymentStatus: string; shippingAddress: { recipientName: string; phone: string; email: string | null; address: string; city: string; state: string; postalCode: string; country: string } | null } }) {
  const utils = trpc.useUtils();
  const [senderCode, setSenderCode] = useState("");
  const [categoryId, setCategoryId] = useState("1");
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().slice(0, 10));
  const [email, setEmail] = useState(order.shippingAddress?.email ?? "");
  const [addressCode, setAddressCode] = useState<number | null>(null);
  const [shipmentId, setShipmentId] = useState<number | null>(null);
  const [couriers, setCouriers] = useState<Array<Record<string, any>>>([]);
  const [selectedCourier, setSelectedCourier] = useState("");
  const [message, setMessage] = useState("");
  const list = trpc.shipping.list.useQuery({ businessId, orderId: order.id });
  const validate = trpc.shipping.validateAddress.useMutation({
    onSuccess: data => {
      const code = Number((data as Record<string, unknown>).address_code);
      if (!Number.isInteger(code) || code <= 0) { setMessage("Shipbubble did not return a validated address code."); return; }
      setAddressCode(code); setMessage("Recipient address validated.");
    },
    onError: error => setMessage(error.message),
  });
  const quote = trpc.shipping.quote.useMutation({
    onSuccess: data => {
      setShipmentId(data.shipmentId ?? null);
      setCouriers(data.couriers as Array<Record<string, any>>);
      setSelectedCourier("");
      setMessage("Courier rates loaded. Select a courier to book delivery.");
    },
    onError: error => setMessage(error.message),
  });
  const book = trpc.shipping.book.useMutation({
    onSuccess: async () => {
      setMessage("Shipment booked with Shipbubble.");
      setCouriers([]);
      await Promise.all([list.refetch(), utils.orders.list.invalidate({ businessId })]);
    },
    onError: error => setMessage(error.message),
  });
  const sync = trpc.shipping.syncTracking.useMutation({
    onSuccess: async () => { setMessage("Tracking details refreshed."); await list.refetch(); },
    onError: error => setMessage(error.message),
  });
  const recipient = order.shippingAddress;
  if (order.fulfillmentMethod !== "delivery" || !recipient) return null;
  if (list.isLoading) return <div className="shipping-order-controls" role="status">Loading shipment details…</div>;
  if (list.error) return <div className="shipping-order-controls" role="alert">Could not load shipment details: {list.error.message} <Button variant="ghost" onClick={() => void list.refetch()}>Retry</Button></div>;
  const selected = couriers.find(rate => String(rate.courier_id) === selectedCourier);
  const validateRecipient = () => {
    if (!recipient || !email.trim()) { setMessage("Add the customer's email to validate this address."); return; }
    validate.mutate({ businessId, address: { name: recipient.recipientName, email: email.trim(), phone: recipient.phone, address: [recipient.address, recipient.city, recipient.state, recipient.postalCode, recipient.country].filter(Boolean).join(", ") } });
  };
  return <div className="shipping-order-controls">
    <div className="shipping-order-heading"><strong>Delivery · Shipbubble</strong>{list.data?.[0]?.status && <Pill tone="blue">{list.data[0].status}</Pill>}</div>
    {list.data?.[0]?.providerOrderId ? <div className="form-actions"><span>{list.data[0].courierName ?? "Courier"} · {list.data[0].trackingCode ?? list.data[0].providerOrderId}</span>{list.data[0].trackingUrl && <a href={list.data[0].trackingUrl} target="_blank" rel="noopener noreferrer">Track shipment</a>}<Button variant="ghost" disabled={sync.isPending} onClick={() => sync.mutate({ businessId, orderId: order.id })}>Refresh tracking</Button></div> : <>
      <div className="form-row">
        <label>Sender address code<input inputMode="numeric" value={senderCode} onChange={event => setSenderCode(event.target.value)} placeholder="Shipbubble pickup address code" /></label>
        <label>Package category ID<input inputMode="numeric" value={categoryId} onChange={event => setCategoryId(event.target.value)} /></label><label>Pickup date<input type="date" value={pickupDate} onChange={event => setPickupDate(event.target.value)} /></label>
        <label>Recipient email<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="Customer email" /></label>
      </div>
      <div className="form-actions">
        <Button variant="secondary" disabled={validate.isPending} onClick={validateRecipient}>{validate.isPending ? "Validating…" : addressCode ? "Address validated" : "Validate recipient address"}</Button>
        <Button variant="secondary" disabled={!addressCode || !senderCode || quote.isPending} onClick={() => quote.mutate({ businessId, orderId: order.id, senderAddressCode: Number(senderCode), recipientAddressCode: addressCode!, pickupDate, categoryId: Number(categoryId) })}>{quote.isPending ? "Getting rates…" : "Get courier rates"}</Button>
      </div>
      {couriers.length > 0 && <div className="form-row"><label>Courier<select value={selectedCourier} onChange={event => setSelectedCourier(event.target.value)}><option value="">Choose courier</option>{couriers.map((rate, index) => <option key={String(rate.courier_id) + index} value={String(rate.courier_id)}>{rate.courier_name} · {formatNaira(Number(rate.rate_card_amount ?? rate.total))} · {rate.delivery_eta ?? "ETA unavailable"}</option>)}</select></label><Button variant="coral" disabled={!selected || book.isPending || !shipmentId} onClick={() => { if (!selected || !shipmentId) return; book.mutate({ businessId, orderId: order.id, shipmentId, courierId: selected.courier_id, serviceCode: selected.service_code }); }}>{book.isPending ? "Booking…" : "Book shipment"}</Button></div>}
    </>}
    {message && <small className="form-hint">{message}</small>}
  </div>;
}

function OrdersView({ businessId }: { businessId?: number }) {
  const query = trpc.orders.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const productsQuery = trpc.products.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [demoOrders, setDemoOrders] = useState(readOrders());
  const [open, setOpen] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [items, setItems] = useState<Array<{ productId: number; quantity: number; options?: Record<string, string> }>>([]);
  const [paymentOrderId, setPaymentOrderId] = useState<number | null>(null);
  const [paymentEmail, setPaymentEmail] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  const [error, setError] = useState("");
  const availableProducts = productsQuery.data ?? [];
  const selectedProduct = availableProducts.find(product => product.id === Number(selectedProductId));
  const selectedItems = items.map(item => ({
    ...item,
    product: availableProducts.find(product => product.id === item.productId),
  })).filter((item): item is typeof item & { product: NonNullable<typeof item.product> } => Boolean(item.product));
  const subtotal = selectedItems.reduce((sum, item) => sum + Math.round(Number(item.product.price) * 100) * item.quantity, 0) / 100;
  const create = trpc.orders.create.useMutation({
    onSuccess: async () => {
      if (businessId) await utils.orders.list.invalidate({ businessId });
      setOpen(false); setItems([]); setDeliveryFee("0"); setSelectedProductId(""); setQuantity("1"); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const updateStatus = trpc.orders.updateStatus.useMutation({
    onSuccess: async () => {
      if (businessId) {
        await Promise.all([
          utils.orders.list.invalidate({ businessId }),
          utils.products.list.invalidate({ businessId }),
          utils.inventory.history.invalidate({ businessId }),
        ]);
      }
      setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const nextStatuses: Record<string, string[]> = {
    pending: ["confirmed", "processing", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "delivered", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };
  const initializePayment = trpc.payments.initializePaystack.useMutation({
    onSuccess: async result => {
      setPaymentLink(result.authorizationUrl);
      if (businessId) await Promise.all([utils.orders.list.invalidate({ businessId }), utils.payments.list.invalidate({ businessId })]);
    },
    onError: mutationError => setError(mutationError.message),
  });
  const submitPaymentLink = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (businessId && paymentOrderId) initializePayment.mutate({ businessId, orderId: paymentOrderId, customerEmail: paymentEmail.trim() });
  };
  const addItem = () => {
    const productId = Number(selectedProductId), amount = Number(quantity);
    if (!productId || !Number.isInteger(amount) || amount < 1) return;
    const product = availableProducts.find(item => item.id === productId);
    if (!product) return;
    if (product.options.length && product.options.some(group => !selectedOptions[group.name])) {
      setError("Choose every required product option before adding the item.");
      return;
    }
    const options = product.options.length ? selectedOptions : {};
    const optionKey = JSON.stringify(Object.entries(options).sort(([a], [b]) => a.localeCompare(b)));
    setItems(current => {
      const existing = current.find(item => item.productId === productId &&
        JSON.stringify(Object.entries(item.options ?? {}).sort(([a], [b]) => a.localeCompare(b))) === optionKey);
      if (existing) return current.map(item => item === existing ? { ...item, quantity: item.quantity + amount } : item);
      return [...current, { productId, quantity: amount, options }];
    });
    setSelectedProductId("");
    setSelectedOptions({});
    setQuantity("1");
    setError("");
  };
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId || !items.length) return;
    create.mutate({ businessId, items, deliveryFee: Number(deliveryFee), channel: "dashboard" });
  };
  const process = (id: string) => {
    const next = demoOrders.map(order => order.id === id ? { ...order, status: order.status === "Paid" ? "Processing" as const : order.status } : order);
    setDemoOrders(next); saveOrders(next);
  };
  const saved = query.data ?? [];
  const needsProcessing = businessId ? saved.filter(order => order.status === "pending" || order.status === "confirmed").length : demoOrders.filter(order => order.status === "Paid").length;
  return <div className="subview">
    {(query.error || productsQuery.error) && <p className="form-error" role="alert">Could not load order data: {(query.error || productsQuery.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([query.refetch(), productsQuery.refetch()])}>Retry</Button></p>}
    
    <div className="subview-head"><div><span className="eyebrow">COMMERCE</span><h2>Orders</h2><p>One timeline from checkout to doorstep.</p></div><Button variant="secondary" onClick={() => setOpen(value => !value)}><Plus size={15} /> New order</Button></div>
    {open && <form className="panel inline-create-form" onSubmit={submit}>
      <div className="form-row">
        <label>Product<select value={selectedProductId} onChange={event => { const id = event.target.value; setSelectedProductId(id); const product = availableProducts.find(item => item.id === Number(id)); setSelectedOptions(Object.fromEntries((product?.options ?? []).map(group => [group.name, group.values[0] ?? ""]))); }} disabled={!availableProducts.length}><option value="">Choose a saved product</option>{availableProducts.filter(product => product.status === "active").map(product => <option key={product.id} value={product.id}>{product.name} · {formatNaira(Number(product.price))}</option>)}</select></label>
        <label>Quantity<input type="number" min="1" max="100000" step="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
        <Button type="button" variant="secondary" onClick={addItem} disabled={!selectedProductId || !Number.isInteger(Number(quantity)) || Number(quantity) < 1}><Plus size={14} /> Add item</Button>
      </div>
      {selectedProduct?.options.map(group => <label key={group.name}>{group.name}<select value={selectedOptions[group.name] ?? ""} onChange={event => setSelectedOptions(current => ({ ...current, [group.name]: event.target.value }))}>{group.values.map(value => <option key={value} value={value}>{value}</option>)}</select></label>)}
      {selectedItems.length > 0 && <div className="order-line-editor">{selectedItems.map((item, index) => <div className="order-line-edit" key={item.productId + ":" + JSON.stringify(item.options) + ":" + index}><span>{item.product.name}<small>{Object.entries(item.options ?? {}).map(([key, value]) => key + ": " + value).join(" · ") || "Standard"} · {formatNaira(Number(item.product.price))} each</small></span><strong>× {item.quantity}</strong><strong>{formatNaira(Number(item.product.price) * item.quantity)}</strong><button type="button" className="text-btn" onClick={() => setItems(current => current.filter(line => line.productId !== item.productId || JSON.stringify(line.options ?? {}) !== JSON.stringify(item.options ?? {})))}>Remove</button></div>)}</div>}
      <label>Delivery fee (₦)<input type="number" min="0" step="0.01" value={deliveryFee} onChange={event => setDeliveryFee(event.target.value)} /></label>
      <div className="order-create-total"><span>Items subtotal</span><strong>{formatNaira(subtotal)}</strong><span>Order total</span><strong>{formatNaira(subtotal + Number(deliveryFee || 0))}</strong></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button type="submit" variant="coral" disabled={!businessId || !items.length || create.isPending || productsQuery.isLoading}>{create.isPending ? "Saving…" : "Create order"}</Button><Button type="button" variant="ghost" onClick={() => { setOpen(false); setError(""); }}>Cancel</Button></div>
      {!businessId && <p className="form-hint">Order creation is available after you create a business workspace.</p>}
      {businessId && !productsQuery.isLoading && !availableProducts.some(product => product.status === "active") && <p className="form-hint">Add an active product to your catalogue before creating an order.</p>}
    </form>}
    {paymentOrderId !== null && <form className="panel inline-create-form payment-link-form" onSubmit={submitPaymentLink}>
      <strong>Collect payment for order #{paymentOrderId}</strong>
      <label>Customer email<input type="email" required value={paymentEmail} onChange={event => setPaymentEmail(event.target.value)} placeholder="customer@example.com" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button type="submit" variant="coral" disabled={initializePayment.isPending || !paymentEmail.trim()}>{initializePayment.isPending ? "Connecting to Paystack…" : "Create Paystack checkout"}</Button><Button type="button" variant="ghost" onClick={() => { setPaymentOrderId(null); setPaymentLink(""); setError(""); }}>Cancel</Button></div>
      {paymentLink && <p className="form-hint">Payment link created: <a href={paymentLink} target="_blank" rel="noopener noreferrer">Open Paystack checkout</a></p>}
    </form>}
    <div className="order-summary-strip"><div><span>All orders</span><strong>{businessId ? saved.length : demoOrders.length}</strong></div><div><span>Needs processing</span><strong className="coral-text">{needsProcessing}</strong></div><div><span>Paid orders</span><strong>{businessId ? saved.filter(order => order.paymentStatus === "paid").length : "—"}</strong></div><div><span>Data source</span><strong>{businessId ? "Database" : "Demo"}</strong></div></div>
    <div className="panel full-orders-panel"><div className="orders-table"><div className="order-row table-head"><span>ORDER</span><span>CUSTOMER</span><span>DETAIL</span><span>AMOUNT</span><span>STATUS</span><span /></div>
      {query.isLoading && businessId ? <div className="empty-state">Loading orders…</div> : businessId ? saved.map(order => <div className="order-list-item" key={order.id}><div className="order-row">
        <span className="order-id">{order.orderNumber}<small>{order.channel} · {new Date(order.createdAt).toLocaleString("en-NG")}</small></span>
        <span>{order.customerId ? "Customer #" + order.customerId : "Walk-in customer"}</span>
        <span>{order.items.length ? order.items.map(item => `${item.productName}${item.options ? " (" + Object.entries(item.options).map(([key, value]) => key + ": " + value).join(", ") + ")" : ""} × ${item.quantity}`).join(", ") : "Legacy order · no item details"}<small>{order.fulfillmentMethod === "delivery" ? "Delivery · " + (order.shippingAddress?.city ?? "") + ", " + (order.shippingAddress?.state ?? "") : "Pickup"}</small></span>
        <strong>{formatNaira(Number(order.total))}</strong>
        <span className="order-status-actions"><Pill>{order.status}</Pill>{nextStatuses[order.status]?.length ? <select aria-label={`Update ${order.orderNumber} status`} defaultValue="" disabled={updateStatus.isPending} onChange={event => { const status = event.target.value as "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"; if (status && businessId) updateStatus.mutate({ businessId, orderId: order.id, status }); }}><option value="">Update…</option>{nextStatuses[order.status].map(status => <option key={status} value={status}>{status}</option>)}</select> : null}</span>{order.paymentStatus !== "paid" && order.status !== "cancelled" && order.paymentStatus !== "pending" ? <button className="text-btn" onClick={() => { setPaymentOrderId(order.id); setPaymentEmail(""); setPaymentLink(""); setError(""); }}>Collect payment</button> : null}
        <span className="row-more" aria-hidden="true"><MoreHorizontal size={16} /></span>
      </div><ShippingControls businessId={businessId!} order={order} /></div>) : demoOrders.map(order => <div className="order-row" key={order.id}>
        <span className="order-id">{order.id}<small>{order.channel} · {order.time}</small></span><span>{order.customer}</span><span>{order.item}</span><strong>{formatNaira(order.amount)}</strong><button className={"status status-" + order.status.toLowerCase()} onClick={() => process(order.id)}><span className="status-dot" /> {order.status}</button><span className="row-more" aria-hidden="true"><MoreHorizontal size={16} /></span>
      </div>)}
      {businessId && !query.isLoading && saved.length === 0 && <div className="empty-state">No orders yet. Create a manual order with saved catalogue products. Storefront demo checkout remains simulated.</div>}
    </div></div>
  </div>;
}
type StorefrontDraft = {
  templateId?: string | null;
  fontFamily: "serif" | "sans" | "display";
  heroLayout: "split" | "center" | "image";
  showAnnouncement: boolean;
  showProducts: boolean;
  showAbout: boolean;
  showContact: boolean;
  ctaLabel: string;
  footerNote: string;
  description: string; heroTitle: string; heroSubtitle: string; announcement: string;
  primaryColor: string; accentColor: string; heroImageUrl: string | null; logoUrl: string | null;
  aboutTitle: string; aboutBody: string;
};

const emptyStorefrontDraft = (name = "Your business"): StorefrontDraft => ({
  templateId: null,
  fontFamily: "sans",
  heroLayout: "split",
  showAnnouncement: true,
  showProducts: true,
  showAbout: true,
  showContact: true,
  ctaLabel: "Explore products",
  footerNote: "Orders are managed directly by this business.",
  description: `Discover products and collections from ${name}.`,
  heroTitle: name,
  heroSubtitle: "Explore the latest collection and place an order directly with the business.",
  announcement: "Welcome to our store",
  primaryColor: "#F05D45",
  accentColor: "#1E3A32",
  heroImageUrl: null,
  logoUrl: null,
  aboutTitle: `About ${name}`,
  aboutBody: `Thank you for supporting ${name}. Contact the business for product questions, fulfilment and delivery details.`,
});

function BuilderView({ businessId, businessName, businessSlug }: { businessId?: number; businessName?: string; businessSlug?: string }) {
  const utils = trpc.useUtils();
  const settings = trpc.storefront.settings.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const revisions = trpc.storefront.revisions.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const [config, setConfig] = useState<StorefrontDraft>(() => emptyStorefrontDraft(businessName));
  const [instruction, setInstruction] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const requestedTemplate = new URLSearchParams(window.location.search).get("template");
    if (settings.data?.config) {
      const savedTemplate = requestedTemplate || settings.data.config.templateId || null;
      const selectedTemplate = industryTemplates.find(template => template.id === savedTemplate);
      setConfig({ ...emptyStorefrontDraft(businessName), ...settings.data.config, templateId: savedTemplate, ...(requestedTemplate && requestedTemplate !== settings.data.config.templateId && selectedTemplate ? { primaryColor: selectedTemplate.design.palette[2], accentColor: selectedTemplate.design.palette[0] } : {}), fontFamily: settings.data.config.fontFamily ?? selectedTemplate?.design.font ?? "sans", heroLayout: settings.data.config.heroLayout ?? (selectedTemplate?.design.hero === "center" ? "center" : selectedTemplate?.design.hero === "image" ? "image" : "split"), showAnnouncement: settings.data.config.showAnnouncement ?? true, showProducts: settings.data.config.showProducts ?? true, showAbout: settings.data.config.showAbout ?? true, showContact: settings.data.config.showContact ?? true, ctaLabel: settings.data.config.ctaLabel ?? "Explore products", footerNote: settings.data.config.footerNote ?? "Orders are managed directly by this business." });
    }
    else if (businessName) {
      const selectedTemplate = industryTemplates.find(template => template.id === requestedTemplate);
      setConfig({ ...emptyStorefrontDraft(businessName), templateId: selectedTemplate?.id ?? null, fontFamily: selectedTemplate?.design.font ?? "sans" });
    }
  }, [settings.data?.config, businessName]);
  const saveDraft = trpc.storefront.saveDraft.useMutation({
    onSuccess: async () => {
      setNotice("Draft saved. Your live storefront has not changed.");
      setError("");
      if (businessId) await utils.storefront.settings.invalidate({ businessId });
    },
    onError: mutationError => setError(mutationError.message),
  });
  const publish = trpc.storefront.publish.useMutation({
    onSuccess: async result => {
      setNotice(`Storefront published · revision ${result.revision}`);
      setError("");
      if (businessId) await Promise.all([
        utils.storefront.settings.invalidate({ businessId }),
        utils.storefront.revisions.invalidate({ businessId }),
        utils.storefront.get.invalidate({ slug: businessSlug || "" }),
      ]);
    },
    onError: mutationError => setError(mutationError.message),
  });
  const restore = trpc.storefront.restoreRevision.useMutation({
    onSuccess: async result => {
      setNotice(`Revision ${result.restoredRevision} restored and published.`);
      if (businessId) await Promise.all([
        utils.storefront.settings.invalidate({ businessId }),
        utils.storefront.revisions.invalidate({ businessId }),
      ]);
    },
    onError: mutationError => setError(mutationError.message),
  });
  const update = <K extends keyof StorefrontDraft,>(key: K, value: StorefrontDraft[K]) => setConfig(current => ({ ...current, [key]: value }));
  const applySuggestion = () => {
    const prompt = instruction.trim();
    if (!prompt) return;
    setSuggestion(`Review this design direction before publishing: ${prompt}. Your current content and product catalogue will remain unchanged until you save and publish the edited fields.`);
  };
  const submit = (publishNow: boolean) => {
    if (!businessId) return;
    setError("");
    (publishNow ? publish.mutate : saveDraft.mutate)({ businessId, config });
  };
  const busy = saveDraft.isPending || publish.isPending;
  const activeTemplate = industryTemplates.find(template => template.id === config.templateId);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  if (!businessId) return <div className="panel empty-state">Create or select a business before editing its storefront.</div>;
  return <div className="builder-view">
    {(settings.error || revisions.error) && <p className="form-error" role="alert">Could not load storefront settings: {(settings.error || revisions.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([settings.refetch(), revisions.refetch()])}>Retry</Button></p>}
    
    <div className="subview-head"><div><span className="eyebrow">STOREFRONT STUDIO</span><h2>Build a storefront that feels like you.</h2><p>Changes are saved as a draft. Publishing updates the public storefront.</p></div>
      <div className="builder-head-actions"><Pill tone={settings.data?.isPublished ? "green" : "coral"}>{settings.data?.isPublished ? "Published" : "Not published"}</Pill>
        <Button variant="secondary" onClick={() => window.open(`/store/${businessSlug || ""}`, "_blank")}><Eye size={15} /> Preview</Button>
        <Button variant="secondary" onClick={() => submit(false)} disabled={busy}>{saveDraft.isPending ? "Saving…" : "Save draft"}</Button>
        <Button variant="coral" onClick={() => submit(true)} disabled={busy}><Globe2 size={15} /> {publish.isPending ? "Publishing…" : "Publish"}</Button>
      </div>
    </div>
    {settings.isLoading ? <div className="panel empty-state">Loading storefront settings…</div> : <div className="builder-layout">
      <div className="builder-controls">
        <div className="control-section"><div className="control-label"><span>SELECTED WEBSITE DESIGN</span><Pill tone="green">{activeTemplate ? activeTemplate.design.name : "Starter"}</Pill></div>
          <p className="form-hint">{activeTemplate ? activeTemplate.description : "Choose a design from the template marketplace to apply its page structure and visual direction."}</p>
          <Button variant="secondary" onClick={() => window.location.assign("/templates")}>Browse website designs <ArrowUpRight size={14} /></Button>
        </div>
        <div className="control-section"><div className="control-label"><span>LAYOUT & PAGE SECTIONS</span><LayoutDashboard size={15} /></div>
          <label>Hero layout<select value={config.heroLayout} onChange={event => update("heroLayout", event.target.value as StorefrontDraft["heroLayout"])}><option value="split">Split image and text</option><option value="center">Centered headline</option><option value="image">Image-led hero</option></select></label>
          <label>Typography<select value={config.fontFamily} onChange={event => update("fontFamily", event.target.value as StorefrontDraft["fontFamily"])}><option value="sans">Modern sans-serif</option><option value="serif">Editorial serif</option><option value="display">Bold display</option></select></label>
          <label>Primary call-to-action<input maxLength={48} value={config.ctaLabel} onChange={event => update("ctaLabel", event.target.value)} /></label>
          <div className="builder-section-toggles">
            <label><input type="checkbox" checked={config.showAnnouncement} onChange={event => setConfig(current => ({ ...current, showAnnouncement: event.target.checked }))} /> Announcement bar</label>
            <label><input type="checkbox" checked={config.showProducts} onChange={event => setConfig(current => ({ ...current, showProducts: event.target.checked }))} /> Product catalogue</label>
            <label><input type="checkbox" checked={config.showAbout} onChange={event => setConfig(current => ({ ...current, showAbout: event.target.checked }))} /> About section</label>
            <label><input type="checkbox" checked={config.showContact} onChange={event => setConfig(current => ({ ...current, showContact: event.target.checked }))} /> Contact section</label>
          </div>
          <label>Footer note<input maxLength={240} value={config.footerNote} onChange={event => update("footerNote", event.target.value)} /></label>
        </div>
        <div className="control-section"><div className="control-label"><span>STORE IDENTITY</span><MoreHorizontal size={15} /></div>
          <label>Announcement<input maxLength={180} value={config.announcement} onChange={event => update("announcement", event.target.value)} /></label>
          <label>Store description<textarea maxLength={1200} value={config.description} onChange={event => update("description", event.target.value)} /></label>
          <label>Hero headline<input maxLength={160} value={config.heroTitle} onChange={event => update("heroTitle", event.target.value)} /></label>
          <label>Hero subtitle<textarea maxLength={1200} value={config.heroSubtitle} onChange={event => update("heroSubtitle", event.target.value)} /></label>
        </div>
        <div className="control-section"><div className="control-label"><span>BRAND SYSTEM</span><MoreHorizontal size={15} /></div>
          <label>Primary colour<input type="color" value={config.primaryColor} onChange={event => update("primaryColor", event.target.value)} /></label>
          <label>Accent colour<input type="color" value={config.accentColor} onChange={event => update("accentColor", event.target.value)} /></label>
          <label>Hero image URL<input type="url" placeholder="https://…" value={config.heroImageUrl ?? ""} onChange={event => setConfig(current => ({ ...current, heroImageUrl: event.target.value || null }))} /></label>
          <label>Logo URL<input type="url" placeholder="https://…" value={config.logoUrl ?? ""} onChange={event => setConfig(current => ({ ...current, logoUrl: event.target.value || null }))} /></label>
        </div>
        <div className="control-section"><div className="control-label"><span>ABOUT YOUR BUSINESS</span><MoreHorizontal size={15} /></div>
          <label>Section heading<input maxLength={180} value={config.aboutTitle} onChange={event => update("aboutTitle", event.target.value)} /></label>
          <label>Story<textarea maxLength={3000} value={config.aboutBody} onChange={event => update("aboutBody", event.target.value)} /></label>
        </div>
        <div className="control-section ai-editor"><div className="control-label"><span><WandSparkles size={14} /> DESIGN DIRECTION</span><Pill tone="blue">DRAFT</Pill></div>
          <p>Write the direction you want to explore. Review the suggestion, edit the fields above, then save or publish.</p>
          <textarea value={instruction} onChange={event => setInstruction(event.target.value)} placeholder="e.g. Make the brand feel more premium and minimal…" />
          <Button variant="dark" onClick={applySuggestion}><Sparkles size={14} /> Prepare suggestion</Button>
          {suggestion && <div className="ai-suggestion"><p>{suggestion}</p><button onClick={() => setSuggestion(null)}>Dismiss</button></div>}
        </div>
        <div className="control-section"><div className="control-label"><span>VERSION HISTORY</span><MoreHorizontal size={15} /></div>
          {revisions.data?.length ? revisions.data.map(revision => <div className="revision-row" key={revision.id}><span>Revision {revision.revision}<small>{new Date(revision.createdAt).toLocaleString("en-NG")}</small></span><button onClick={() => restore.mutate({ businessId, revisionId: revision.id })} disabled={restore.isPending}>Restore</button></div>) : <p>No published revisions yet.</p>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="form-hint" role="status">{notice}</p>}
      </div>
      <div className="builder-preview"><div className="preview-toolbar"><div className="device-toggle"><button className={previewDevice === "desktop" ? "active" : ""} onClick={() => setPreviewDevice("desktop")} aria-label="Desktop preview"><MonitorIcon /></button><button className={previewDevice === "mobile" ? "active" : ""} onClick={() => setPreviewDevice("mobile")} aria-label="Mobile preview"><PhoneIcon /></button></div><span><span className="pulse-dot" /> Draft preview</span></div>
        <div className={"store-preview builder-preview-" + previewDevice} data-hero-layout={config.heroLayout} style={{ "--store-primary": config.primaryColor, "--store-accent": config.accentColor, fontFamily: config.fontFamily === "serif" ? "Georgia, serif" : config.fontFamily === "display" ? "Arial Black, sans-serif" : "Arial, sans-serif" } as React.CSSProperties}>
          {activeTemplate ? <TemplateSitePreview template={activeTemplate} businessName={businessName} headline={config.heroTitle} subtitle={config.heroSubtitle} config={config} mobile={previewDevice === "mobile"} /> : <><div className="store-preview-nav"><strong>{businessName || "YOUR BUSINESS"}</strong><div><span>Shop</span><span>About</span></div><div><ShoppingBag size={14} /></div></div>
          <div className="store-hero-preview"><div><small>{config.announcement}</small><h3>{config.heroTitle}</h3><p>{config.heroSubtitle}</p><span className="mock-action">Explore products <ArrowUpRight size={14} /></span></div><div className="preview-hero-image">{config.heroImageUrl ? <img src={config.heroImageUrl} alt="" /> : <div className="store-image-placeholder"><Store size={38} /></div>}</div></div>
          <div className="preview-products"><div className="preview-section-title"><span>ABOUT THE BUSINESS</span></div><h3>{config.aboutTitle}</h3><p>{config.aboutBody}</p></div></>}
        </div>
      </div>
    </div>}
  </div>;
}
function MonitorIcon() { return <span className="monitor-icon" />; }
function PhoneIcon() { return <span className="phone-icon" />; }

type AssistantMessage = {
  role: "assistant" | "user";
  text: string;
  sources?: string[];
};

function AssistantView({ businessId, businessName }: { businessId?: number; businessName?: string }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversationId, setConversationId] = useState<number | undefined>();
  const conversations = trpc.assistant.conversations.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const savedMessages = trpc.assistant.messages.useQuery({ businessId: businessId ?? 0, conversationId: conversationId ?? 0 }, { enabled: Boolean(businessId && conversationId) });
  const askMutation = trpc.assistant.ask.useMutation({ onSuccess: async result => { setConversationId(result.conversationId); await conversations.refetch(); } });

  useEffect(() => {
    setConversationId(undefined);
    setMessages([{
      role: "assistant",
      text: businessName
        ? `I’m ready to help with ${businessName}. I’ll answer from its saved products, orders, customers, services and bookings. I won’t change records or send messages.`
        : "Choose a business to start asking questions about its records.",
    }]);
  }, [businessId, businessName]);

  useEffect(() => {
    if (!savedMessages.data) return;
    setMessages(savedMessages.data.map(message => ({
      role: message.role as "assistant" | "user", text: message.content, sources: message.sources ?? undefined,
    })));
  }, [savedMessages.data]);

  const ask = async (text = question) => {
    const prompt = text.trim();
    if (!prompt || !businessId || askMutation.isPending) return;
    setQuestion("");
    setMessages(previous => [...previous, { role: "user", text: prompt }]);
    try {
      const result = await askMutation.mutateAsync({ businessId, question: prompt, ...(conversationId ? { conversationId } : {}) });
      setConversationId(result.conversationId);
      setMessages(previous => [...previous, {
        role: "assistant",
        text: result.answer,
        sources: result.sources,
      }]);
    } catch (error) {
      setMessages(previous => [...previous, {
        role: "assistant",
        text: error instanceof Error ? error.message : "Naija AI is temporarily unavailable. Try again shortly.",
      }]);
    }
  };

  const prompts = [
    "How much paid revenue came in today?",
    "Which products are low in stock?",
    "Which products are selling best?",
    "What orders are still pending?",
    "Draft a promotion using my products",
  ];

  return <div className="assistant-view">
    <div className="subview-head">
      <div><span className="eyebrow">NAIJA AI</span><h2>Your business, in plain English.</h2><p>Answers are generated from this business’s records. Nothing changes unless you take a separate action.</p></div>
      <Pill tone="blue"><Sparkles size={12} /> {businessId ? "Business context on" : "Choose a business"}</Pill>
    </div>
    <div className="assistant-layout">
      <div className="assistant-chat panel"><div className="assistant-history"><strong>Recent chats</strong>
          {conversations.isLoading && <p>Loading saved chats…</p>}
          {conversations.error && <p role="alert">Could not load saved chats: {conversations.error.message} <button type="button" onClick={() => void conversations.refetch()}>Retry</button></p>}
          {!conversations.isLoading && !conversations.error && (conversations.data?.length ? conversations.data.map(item => <button type="button" key={item.id} className={conversationId === item.id ? "active" : ""} onClick={() => setConversationId(item.id)}>{item.title}</button>) : <p>No saved conversations yet. Start a new chat below.</p>)}
        </div>
        <div className="chat-head">
          <div className="ai-avatar"><Sparkles size={16} /></div>
          <div><strong>Naija AI</strong><span>{businessName || "Business assistant"} · live database context</span></div>
          <span className="chat-live"><i /> {askMutation.isPending ? "Thinking" : "Ready"}</span><button type="button" onClick={() => { setConversationId(undefined); setMessages([]); }} className="new-chat-button">New chat</button>
        </div>
        <div className="chat-messages">
          {savedMessages.isLoading && conversationId && <p className="form-hint" role="status">Loading conversation…</p>}
          {savedMessages.error && <p className="form-error" role="alert">Could not load this conversation: {savedMessages.error.message}</p>}
          {messages.map((message, i) => <div key={i} className={`message ${message.role}`}>
            <div className="message-avatar">{message.role === "assistant" ? <Sparkles size={13} /> : "YOU"}</div>
            <div><p>{message.text}</p>{message.role === "assistant" && message.sources?.length ? <span className="source-tag"><FileText size={11} /> Sources: {message.sources.join(", ")}</span> : null}</div>
          </div>)}
          {askMutation.isPending && <div className="message assistant"><div className="message-avatar"><Sparkles size={13} /></div><div><p>Checking your business records…</p></div></div>}
        </div>
        <div className="quick-prompts">{prompts.map(prompt => <button key={prompt} disabled={!businessId || askMutation.isPending} onClick={() => void ask(prompt)}>{prompt}</button>)}</div>
        <form className="chat-input" onSubmit={event => { event.preventDefault(); void ask(); }}>
          <input value={question} onChange={event => setQuestion(event.target.value)} placeholder={businessId ? "Ask about this business…" : "Select a business first"} disabled={!businessId || askMutation.isPending} />
          <button type="submit" disabled={!businessId || askMutation.isPending || !question.trim()}><Send size={16} /></button>
        </form>
        <small className="chat-disclaimer"><LockKeyhole size={11} /> Tenant-scoped records only. AI suggestions do not modify data or send messages.</small>
      </div>
      <div className="assistant-side">
        <div className="panel context-panel">
          <div className="panel-heading"><div><small className="eyebrow">BUSINESS CONTEXT</small><h3>What Naija AI can use</h3></div><Settings2 size={15} /></div>
          {["Products & inventory", "Orders & payment records", "Customer count (no contact details)", "Services & bookings"].map((item, i) => <div className="context-row" key={item}><span className={`context-icon c-${i}`}><Check size={13} /></span><span>{item}</span><ChevronRight size={14} /></div>)}
        </div>
        <div className="panel action-panel"><Sparkles size={18} className="coral-icon" /><h3>Record coverage</h3><p>Product rankings use saved line items from paid orders. Older orders without item breakdowns are excluded from those rankings.</p></div>
      </div>
    </div>
  </div>;
}

function WhatsAppView({ businessId }: { businessId?: number }) {
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [businessAccountId, setBusinessAccountId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [subject, setSubject] = useState("A message from your business");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const utils = trpc.useUtils();
  const settings = trpc.communications.settings.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  useEffect(() => { if (settings.data) setAutoReplyEnabled(Boolean(settings.data.whatsappAutoReplyEnabled)); }, [settings.data]);
  const customers = trpc.customers.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const history = trpc.communications.history.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const connect = trpc.communications.configureWhatsApp.useMutation({
    onSuccess: async () => { setAccessToken(""); setVerifyToken(""); setNotice("WhatsApp credentials saved securely."); await settings.refetch(); },
    onError: error => setNotice(error.message),
  });
  const disconnect = trpc.communications.disconnectWhatsApp.useMutation({
    onSuccess: async () => { setNotice("WhatsApp disconnected."); await settings.refetch(); },
    onError: error => setNotice(error.message),
  });
  const send = trpc.communications.send.useMutation({
    onSuccess: async () => { setMessage(""); setNotice("Message accepted by the provider."); await history.refetch(); },
    onError: error => setNotice(error.message),
  });
  const selectedCustomer = customers.data?.find(customer => String(customer.id) === customerId);
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">CUSTOMER COMMUNICATIONS</span><h2>Email and WhatsApp messaging.</h2><p>Send real customer messages from this business. Provider credentials stay on the server and are encrypted before storage.</p></div><Pill tone={settings.data?.whatsappConfigured ? "green" : "coral"}>{settings.data?.whatsappConfigured ? "WhatsApp connected" : "WhatsApp not connected"}</Pill></div>
    {settings.isLoading && <p className="form-hint" role="status">Loading WhatsApp connection settings…</p>}
    {settings.error && <p className="form-error" role="alert">Could not load messaging settings: {settings.error.message}</p>}
    {customers.error && <p className="form-error" role="alert">Could not load customer contacts: {customers.error.message}</p>}
    {history.error && <p className="form-error" role="alert">Could not load message history: {history.error.message}</p>}
    <div className="communications-grid">
      <div className="panel communications-compose">
        <div className="panel-heading"><div><small className="eyebrow">SEND A MESSAGE</small><h3>Contact a customer</h3></div><MessageCircle size={18}/></div>
        <label>Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">Choose customer</option>{customers.data?.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email || customer.phone || "No contact"}</option>)}</select></label>
        <label>Channel<select value={channel} onChange={event => setChannel(event.target.value as "email" | "whatsapp")}><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select></label>
        {channel === "email" && <label>Subject<input value={subject} onChange={event => setSubject(event.target.value)} maxLength={240}/></label>}
        <label>Message<textarea rows={6} value={message} onChange={event => setMessage(event.target.value)} maxLength={4000} placeholder="Write a message to your customer…"/></label>
        <Button variant="coral" disabled={!businessId || !selectedCustomer || !message.trim() || send.isPending || (channel === "email" && !selectedCustomer.email) || (channel === "whatsapp" && !selectedCustomer.phone)} onClick={() => send.mutate({ businessId: businessId!, customerId: Number(customerId), channel, ...(channel === "email" ? { subject } : {}), message })}>{send.isPending ? "Sending…" : "Send message"} <Send size={14}/></Button>
        {notice && <p className="form-hint" role="status">{notice}</p>}
      </div>
      <div className="panel communications-settings">
        <div className="panel-heading"><div><small className="eyebrow">WHATSAPP CLOUD API</small><h3>Connect business number</h3></div><Settings2 size={18}/></div>
        <p className="settings-description">Requires a Meta WhatsApp Business Platform app, a phone number ID, business account ID and permanent access token. The current subscription must include WhatsApp.</p>
        <label>Phone number ID<input value={phoneNumberId} onChange={event => setPhoneNumberId(event.target.value)} placeholder="Meta phone number ID"/></label>
        <label>WhatsApp Business account ID<input value={businessAccountId} onChange={event => setBusinessAccountId(event.target.value)} placeholder="WABA ID"/></label>
        <label>Permanent access token<input type="password" value={accessToken} onChange={event => setAccessToken(event.target.value)} placeholder="Meta system-user token"/></label>
        <label>Webhook verify token<input type="password" value={verifyToken} onChange={event => setVerifyToken(event.target.value)} placeholder="Create a long random token"/></label>
        <label className="auto-reply-toggle"><input type="checkbox" checked={autoReplyEnabled} onChange={event => setAutoReplyEnabled(event.target.checked)}/> Enable AI auto-replies for incoming customer messages</label>
        <small className="settings-description">Auto-replies use the business catalogue and consume the plan’s shared AI token allowance. Turn this on only after checking your catalogue and policies.</small>
        <Button variant="coral" disabled={!businessId || connect.isPending || !phoneNumberId.trim() || !businessAccountId.trim() || accessToken.length < 20 || verifyToken.length < 16} onClick={() => connect.mutate({ businessId: businessId!, phoneNumberId, businessAccountId, accessToken, verifyToken, autoReplyEnabled })}>{connect.isPending ? "Saving…" : "Save WhatsApp connection"}</Button>
        {settings.data?.whatsappConfigured && <Button variant="ghost" disabled={disconnect.isPending} onClick={() => disconnect.mutate({ businessId: businessId! })}>Disconnect WhatsApp</Button>}
        <div className="email-status"><strong>Email provider</strong><Pill tone={settings.data?.emailConfigured ? "green" : "coral"}>{settings.data?.emailConfigured ? "Resend configured" : "Needs server configuration"}</Pill><small>Set RESEND_API_KEY and RESEND_FROM_EMAIL on the server to enable email sending.</small></div>
      </div>
    </div>
    <div className="panel communications-history"><div className="panel-heading"><div><small className="eyebrow">MESSAGE LOG</small><h3>Recent customer messages</h3></div><Pill>{history.data?.length ?? 0} records</Pill></div>
      {history.data?.length ? history.data.map(item => <div className="admin-record-row" key={item.id}><div><strong>{item.channel.toUpperCase()} · {item.recipient}</strong><span>{item.content}</span></div><Pill tone={item.status === "sent" ? "green" : item.status === "failed" ? "coral" : "blue"}>{item.status}</Pill><small>{new Date(item.createdAt).toLocaleString("en-NG")}</small></div>) : <div className="empty-state">Messages sent through this workspace will appear here.</div>}
    </div>
  </div>;
}

function BillingView({ businessId }: { businessId?: number }) {
  const summary = trpc.billing.summary.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const plansQuery = trpc.billing.plans.useQuery();
  const utils = trpc.useUtils();
  const [showPlans, setShowPlans] = useState(false);
  const [error, setError] = useState("");
  const [requested, setRequested] = useState(false);
  const request = trpc.billing.requestPlanChange.useMutation({
    onSuccess: async () => {
      setRequested(true); setError("");
      if (businessId) await utils.billing.summary.invalidate({ businessId });
    },
    onError: mutationError => setError(mutationError.message),
  });
  const current = summary.data?.plan;
  const usage = summary.data?.usage;
  const productPercent = current && usage ? Math.min(100, usage.activeProducts / current.productLimit * 100) : 0;
  const tokenPercent = current && usage ? Math.min(100, usage.aiTokensLast30Days / Math.max(1, current.aiMonthlyTokenLimit) * 100) : 0;
  return <div className="subview billing-view">
    {(summary.error || plansQuery.error) && <p className="form-error" role="alert">Could not load billing details: {(summary.error || plansQuery.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([summary.refetch(), plansQuery.refetch()])}>Retry</Button></p>}
    
    <div className="subview-head"><div><span className="eyebrow">PLANS & BILLING</span><h2>Room to grow into.</h2><p>Your plan limits and actual usage, from the business database.</p></div><Pill tone={summary.data?.subscription.status === "active" ? "green" : "coral"}>{summary.data?.subscription.status ?? "Loading"}</Pill></div>
    {!businessId ? <div className="panel empty-state">Create a business workspace to view its subscription.</div> : summary.isLoading ? <div className="panel empty-state">Loading subscription…</div> : summary.data && current && usage ? <>
      <div className="billing-layout">
        <div className="panel current-plan-card">
          <div className="current-plan-top"><div><small className="eyebrow">CURRENT PLAN</small><h3>{current.name}</h3><p>Plan limits are enforced by the server, not just displayed here.</p></div><div className="plan-price">{formatNaira(Number(current.monthlyPrice))}<small>/ month</small></div></div>
          <div className="plan-progress">
            <div><span>Active products</span><strong>{usage.activeProducts.toLocaleString("en-NG")} / {current.productLimit.toLocaleString("en-NG")}</strong></div>
            <div className="usage-bar"><i style={{ width: productPercent + "%" }} /></div>
          </div>
          <div className="plan-progress">
            <div><span>AI tokens · last 30 days</span><strong>{usage.aiTokensLast30Days.toLocaleString("en-NG")} / {current.aiMonthlyTokenLimit.toLocaleString("en-NG")}</strong></div>
            <div className="usage-bar"><i style={{ width: tokenPercent + "%" }} /></div>
          </div>
          <div className="plan-features">{current.features.map(feature => <span key={feature}><Check size={14} /> {feature}</span>)}</div>
          <Button variant="coral" onClick={() => setShowPlans(!showPlans)}>{showPlans ? "Close plan selector" : "Request a plan change"} <ChevronDown size={15} /></Button>
          {summary.data.pendingRequest && <p className="form-hint">Request awaiting review: {summary.data.pendingRequest.requestedPlan}.</p>}
          {requested && <p className="form-hint">Your request has been sent to the NaijaShop team.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
        <div className="panel invoice-panel">
          <div className="panel-heading"><div><small className="eyebrow">BILLING STATUS</small><h3>Subscription details</h3></div><CreditCard size={16} /></div>
          <div className="invoice-row"><div><strong>Subscription</strong><span>{summary.data.subscription.status}</span></div><Pill tone="green">Active</Pill></div>
          <div className="invoice-row"><div><strong>Started</strong><span>{summary.data.subscription.currentPeriodStart ? new Date(summary.data.subscription.currentPeriodStart).toLocaleDateString("en-NG") : "Not recorded"}</span></div></div>
          <div className="invoice-row"><div><strong>Next billing date</strong><span>{summary.data.subscription.currentPeriodEnd ? new Date(summary.data.subscription.currentPeriodEnd).toLocaleDateString("en-NG") : "Not scheduled"}</span></div></div>
          <p className="form-hint">Online subscription billing and invoice generation are not connected yet. Plan changes are reviewed manually; this screen does not collect a subscription payment.</p>
        </div>
      </div>
      {showPlans && <div className="plan-selector">{(plansQuery.data ?? []).map(plan => <div key={plan.code} className={plan.code === current.code ? "selected" : ""}>
        <div><span>{plan.name}</span><strong>{formatNaira(Number(plan.monthlyPrice))}<small>/mo</small></strong></div>
        <p>{plan.features.join(" · ")}</p>
        {plan.code === current.code ? <Pill tone="green">Current plan</Pill> : <Button variant="secondary" disabled={request.isPending || Boolean(summary.data.pendingRequest)} onClick={() => { setRequested(false); request.mutate({ businessId, planCode: plan.code as "FREE" | "STARTER" | "GROWTH" | "PRO" | "BUSINESS" }); }}>Request this plan</Button>}
      </div>)}</div>}
    </> : <div className="panel empty-state">Subscription details are unavailable.</div>}
  </div>;
}
function AppointmentsView({ businessId }: { businessId: number }) {
  const servicesQuery = trpc.services.list.useQuery({ businessId });
  const bookingsQuery = trpc.bookings.list.useQuery({ businessId });
  const utils = trpc.useUtils();
  const [serviceOpen, setServiceOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [serviceName, setServiceName] = useState("");
  const [serviceDuration, setServiceDuration] = useState("60");
  const [servicePrice, setServicePrice] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [date, setDate] = useState(() => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10); });
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [serviceError, setServiceError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const services = servicesQuery.data ?? [];
  const bookings = bookingsQuery.data ?? [];
  const serviceCreate = trpc.services.create.useMutation({
    onSuccess: async () => { await utils.services.list.invalidate({ businessId }); setServiceOpen(false); setServiceName(""); setServicePrice(""); setServiceDuration("60"); setServiceError(""); },
    onError: error => setServiceError(error.message),
  });
  const bookingStatus = trpc.bookings.updateStatus.useMutation({
    onSuccess: async () => { await utils.bookings.list.invalidate({ businessId }); setBookingError(""); },
    onError: error => setBookingError(error.message),
  });
  const bookingCreate = trpc.bookings.create.useMutation({
    onSuccess: async () => { await utils.bookings.list.invalidate({ businessId }); setBookingOpen(false); setBookingError(""); },
    onError: error => setBookingError(error.message),
  });
  const submitService = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    serviceCreate.mutate({ businessId, name: serviceName.trim(), durationMinutes: Number(serviceDuration), price: Number(servicePrice) });
  };
  const submitBooking = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const startsAt = new Date(date + "T" + startTime);
    const endsAt = new Date(date + "T" + endTime);
    bookingCreate.mutate({ businessId, serviceId: selectedService ? Number(selectedService) : undefined, startsAt, endsAt });
  };
  return <div className="appointments-view">
    {(servicesQuery.error || bookingsQuery.error) && <p className="form-error" role="alert">Could not load appointment records: {(servicesQuery.error || bookingsQuery.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([servicesQuery.refetch(), bookingsQuery.refetch()])}>Retry</Button></p>}
    {(servicesQuery.isLoading || bookingsQuery.isLoading) && <p className="form-hint" role="status">Loading services and bookings…</p>}
    
    <div className="subview-head"><div><span className="eyebrow">SERVICE OPERATIONS</span><h2>Appointments</h2><p>Manage service times and bookings from your saved business records.</p></div><Pill tone="green"><span className="status-dot" /> Live records</Pill></div>
    <div className="subview-stats"><div><span>Services</span><strong>{services.length}</strong></div><div><span>Bookings</span><strong>{bookings.length}</strong></div><div><span>Upcoming</span><strong>{bookings.filter(item => item.startsAt > new Date() && item.status !== "cancelled").length}</strong></div><div><span>Data source</span><strong>Database</strong></div></div>
    <div className="appointments-columns">
      <section className="panel appointment-panel">
        <div className="panel-heading"><div><small className="eyebrow">SERVICE MENU</small><h3>Your services</h3></div><Button variant="secondary" onClick={() => setServiceOpen(value => !value)}><Plus size={14} /> Add service</Button></div>
        {serviceOpen && <form className="inline-create-form" onSubmit={submitService}>
          <label>Service name<input required value={serviceName} onChange={event => setServiceName(event.target.value)} /></label>
          <label>Duration (minutes)<input type="number" min="5" max="1440" required value={serviceDuration} onChange={event => setServiceDuration(event.target.value)} /></label>
          <label>Price (₦)<input type="number" min="0" step="0.01" required value={servicePrice} onChange={event => setServicePrice(event.target.value)} /></label>
          {serviceError && <p className="form-error">{serviceError}</p>}
          <div className="form-actions"><Button type="submit" variant="coral" disabled={serviceCreate.isPending}>{serviceCreate.isPending ? "Saving…" : "Save service"}</Button></div>
        </form>}
        {servicesQuery.isLoading ? <div className="empty-state">Loading services…</div> : services.map(service => <div className="appointment-service-row" key={service.id}><div><strong>{service.name}</strong><span>{service.durationMinutes} minutes</span></div><strong>{formatNaira(Number(service.price))}</strong></div>)}
        {!servicesQuery.isLoading && services.length === 0 && <div className="empty-state">No services yet. Add the services your business offers.</div>}
      </section>
      <section className="panel appointment-panel">
        <div className="panel-heading"><div><small className="eyebrow">BOOKING CALENDAR</small><h3>Upcoming bookings</h3></div><Button variant="coral" onClick={() => setBookingOpen(value => !value)}><Plus size={14} /> New booking</Button></div>
        {bookingOpen && <form className="inline-create-form" onSubmit={submitBooking}>
          <label>Service<select value={selectedService} onChange={event => setSelectedService(event.target.value)}><option value="">No service selected</option>{services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}</select></label>
          <label>Date<input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
          <label>Starts<input type="time" required value={startTime} onChange={event => setStartTime(event.target.value)} /></label>
          <label>Ends<input type="time" required value={endTime} onChange={event => setEndTime(event.target.value)} /></label>
          {bookingError && <p className="form-error">{bookingError}</p>}
          <div className="form-actions"><Button type="submit" variant="coral" disabled={bookingCreate.isPending}>{bookingCreate.isPending ? "Saving…" : "Save booking"}</Button></div>
        </form>}
        {bookingsQuery.isLoading ? <div className="empty-state">Loading bookings…</div> : bookings.slice(0,8).map(booking => <div className="appointment-booking-row" key={booking.id}><div><strong>{booking.bookingNumber}</strong><span>{new Date(booking.startsAt).toLocaleString("en-NG")}</span></div><div className="booking-row-actions"><Pill>{booking.status}</Pill>{booking.status === "requested" && <button disabled={bookingStatus.isPending} onClick={() => bookingStatus.mutate({ businessId, bookingId: booking.id, status: "confirmed" })}>Confirm</button>}{booking.status === "confirmed" && <><button disabled={bookingStatus.isPending} onClick={() => bookingStatus.mutate({ businessId, bookingId: booking.id, status: "completed" })}>Complete</button><button disabled={bookingStatus.isPending} onClick={() => bookingStatus.mutate({ businessId, bookingId: booking.id, status: "no_show" })}>No-show</button></>}{["requested","confirmed"].includes(booking.status) && <button disabled={bookingStatus.isPending} onClick={() => bookingStatus.mutate({ businessId, bookingId: booking.id, status: "cancelled" })}>Cancel</button>}</div></div>)}
        {!bookingsQuery.isLoading && bookings.length === 0 && <div className="empty-state">No bookings yet. Add a booking to start the calendar.</div>}
      </section>
    </div>
  </div>;
}

function IndustryToolsView({ businessId }: { businessId?: number }) {
  const industry = getIndustry(readIndustry());
  const [activeModule, setActiveModule] = useState(industry.modules[0]);
  const moduleCopy: Record<string, { eyebrow: string; title: string; text: string; rows: string[] }> = {
    Appointments: { eyebrow: "SERVICE OPERATIONS", title: "Keep the calendar moving.", text: "Manage availability, service durations and reminders without losing the customer context.", rows: ["Create services", "Schedule bookings", "Keep customer history connected"] },
    Menu: { eyebrow: "FOOD OPERATIONS", title: "A menu that works as hard as the kitchen.", text: "Organise menus, options, opening hours and pickup or delivery orders in one view.", rows: ["Menu and item management", "Pickup and delivery orders", "Opening hours and availability"] },
    "Property listings": { eyebrow: "PROPERTY OPERATIONS", title: "Turn enquiries into viewings.", text: "Keep listings, specifications, agents and viewing appointments connected to every lead.", rows: ["Property catalogue", "Viewing requests", "Agent assignment"] },
    Rooms: { eyebrow: "HOSPITALITY OPERATIONS", title: "Know what is available tonight.", text: "Manage rooms, availability, reservations and guest requests from the same operating layer.", rows: ["Room inventory", "Guest reservations", "Availability calendar"] },
    Projects: { eyebrow: "PROJECT OPERATIONS", title: "Make every brief feel organised.", text: "Track client enquiries, quotes, project stages and delivery without losing the creative thread.", rows: ["Project pipeline", "Quotes and approvals", "Client communication"] },
  };
  const copy = moduleCopy[activeModule] || { eyebrow: "BUSINESS OPERATIONS", title: "A control room for " + industry.name.toLowerCase() + ".", text: "Industry-aware modules keep the workflows that matter visible, without forcing every business into the same dashboard.", rows: ["Your records stay connected", "Workflows match your industry", "More modules are being added"] };
  if (businessId && activeModule === "Appointments") return <AppointmentsView businessId={businessId} />;
  return <div className="subview industry-tools-view"><div className="subview-head"><div><span className="eyebrow">{industry.group.toUpperCase()} / {industry.name.toUpperCase()}</span><h2>{copy.title}</h2><p>{copy.text}</p></div><Pill tone="green"><span className="status-dot" /> Industry mode active</Pill></div><div className="industry-tools-grid"><div className="panel industry-module-list"><div className="panel-heading"><div><small className="eyebrow">YOUR MODULES</small><h3>Built for {industry.name.toLowerCase()}</h3></div><Settings2 size={15} /></div>{industry.modules.map(module => <button key={module} className={module === activeModule ? "active" : ""} onClick={() => setActiveModule(module)}><span className="module-icon"><Sparkles size={13} /></span><span>{module}</span><ChevronRight size={14} /></button>)}<div className="module-note"><LockKeyhole size={13} /> Your business records remain connected across modules.</div></div><div className="panel industry-module-stage"><div className="industry-stage-art"><div className="stage-orbit orbit-one" /><div className="stage-orbit orbit-two" /><Sparkles size={26} /></div><span className="eyebrow">{copy.eyebrow}</span><h3>{copy.title}</h3><p>{copy.text}</p><div className="industry-rows">{copy.rows.map(row => <div key={row}><Check size={13} /><span>{row}</span><ArrowUpRight size={13} /></div>)}</div><Button variant="coral" onClick={() => setActiveModule(industry.modules.includes("Appointments") ? "Appointments" : activeModule)}><Plus size={14} /> Explore {activeModule.toLowerCase()}</Button></div><div className="panel industry-profile"><small className="eyebrow">BUSINESS PROFILE</small><div className="industry-profile-mark">{industry.name.slice(0, 1)}</div><h3>{industry.name}</h3><p>{industry.subcategories.slice(0, 3).join(" · ")}</p><div className="industry-profile-foot"><span>Website template</span><strong>{industryTemplates.find(template => template.industryId === industry.id)?.name || "Your starting point"}</strong></div></div></div></div>;
}
function MerchantWorkspace() {
  const auth = trpc.auth.me.useQuery();
  const [active, setActive] = useState("Overview");
  const [mobileRail, setMobileRail] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const businessQuery = trpc.businesses.list.useQuery(undefined, { enabled: Boolean(auth.data) });
  const [savedId, setSavedId] = useState<number | undefined>(() => {
    const id = Number(localStorage.getItem("naijashop-active-business-id"));
    return id > 0 ? id : undefined;
  });
  useEffect(() => {
    const list = businessQuery.data ?? [];
    if (list.length && !list.some(item => item.id === savedId)) {
      setSavedId(list[0].id);
      localStorage.setItem("naijashop-active-business-id", String(list[0].id));
    }
  }, [businessQuery.data, savedId]);
  const business = businessQuery.data?.find(item => item.id === savedId) ?? businessQuery.data?.[0];
  const businessId = business?.id;
  const inviteToken = new URLSearchParams(window.location.search).get("invite");
  const inviteHandled = useRef(false);
  const utils = trpc.useUtils();
  const acceptInvite = trpc.team.accept.useMutation({
    onSuccess: async result => {
      await utils.businesses.list.invalidate();
      localStorage.setItem("naijashop-active-business-id", String(result.businessId));
      setSavedId(result.businessId);
      setActive("Team");
      setInviteError("");
      window.history.replaceState({}, "", "/merchant");
    },
    onError: error => setInviteError(error.message),
  });
  useEffect(() => {
    if (auth.data && inviteToken && !inviteHandled.current) {
      inviteHandled.current = true;
      acceptInvite.mutate({ token: inviteToken });
    }
  }, [auth.data?.id, inviteToken]);
  if (auth.isLoading) return <div className="auth-loading" role="status">Loading your account…</div>;
  if (!auth.data) return <AuthPage initialMode="login" />;
  if (businessQuery.isLoading) return <div className="auth-loading" role="status">Loading your business workspace…</div>;
  if (businessQuery.error) return <div className="auth-loading"><div><h2>We couldn’t load your businesses.</h2><p role="alert">{businessQuery.error.message}</p><Button onClick={() => void businessQuery.refetch()}>Try again</Button></div></div>;
  if (!businessQuery.data?.length) return <div className="auth-loading"><div><h2>Set up your first business.</h2><p>Your workspace will appear here after you complete business setup.</p><Button variant="coral" onClick={() => window.location.assign("/onboarding")}>Start onboarding</Button></div></div>;
  const views: Record<string, React.ReactNode> = {
    "Industry tools": <IndustryToolsView businessId={businessId} />,
    Overview: <OverviewView onChange={setActive} businessId={businessId} />,
    Storefront: <BuilderView businessId={businessId} businessName={business?.name} businessSlug={business?.slug} />,
    Products: <ProductsView businessId={businessId} />,
    Orders: <OrdersView businessId={businessId} />,
    Customers: <CustomersView businessId={businessId} />,
    Team: <TeamView businessId={businessId} />,
    Media: <MediaView businessId={businessId} />,
    Analytics: <AnalyticsView businessId={businessId} />,
    WhatsApp: <WhatsAppView businessId={businessId} />,
    "AI assistant": <AssistantView businessId={businessId} businessName={business?.name} />,
    Billing: <BillingView businessId={businessId} />,
    Payments: <PaymentsView businessId={businessId} />,
    Support: <SupportView businessId={businessId} />,
    Account: <AccountView />,
    Settings: <SettingsView business={business} />,
  };
  return <div className="workspace-shell">{inviteError && <div className="workspace-invite-error" role="alert">{inviteError}</div>}
    <div className={"rail-wrap " + (mobileRail ? "mobile-open" : "")}><WorkspaceRail active={active} userName={auth.data.name} businessName={business?.name} onChange={name => { setActive(name); setMobileRail(false); }} /></div>
    {mobileRail && <button className="rail-scrim" onClick={() => setMobileRail(false)} />}
    <div className="workspace-main"><WorkspaceTopbar title={active} businessId={businessId} onNavigate={setActive} businessName={business?.name} businesses={businessQuery.data ?? []} activeBusinessId={businessId} onBusinessChange={id => { setSavedId(id); localStorage.setItem("naijashop-active-business-id", String(id)); }} userName={auth.data.name} storeHref={business ? `/store/${business.slug}` : undefined} onMobileMenu={() => setMobileRail(true)} />
      <main className="workspace-content">
        {businessQuery.isLoading ? <div className="panel workspace-loading">Loading your workspace…</div> : <>
          {business && <div className="active-business-strip"><span className="pulse-dot" /> <strong>{business.name}</strong><small>{business.industryId.replaceAll("-", " ")}</small></div>}
          {views[active]}
        </>}
      </main>
    </div>
  </div>;
}

function MediaView({ businessId }: { businessId?: number }) {
  const query = trpc.media.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [purpose, setPurpose] = useState<"logo" | "hero" | "website" | "document">("website");
  const [error, setError] = useState("");
  const [replaceAssetId, setReplaceAssetId] = useState<number | null>(null);
  const removeAsset = trpc.media.delete.useMutation({
    onSuccess: async () => { if (businessId) await utils.media.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const archive = trpc.media.archive.useMutation({
    onSuccess: async () => { if (businessId) await utils.media.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const upload = trpc.media.upload.useMutation({
    onSuccess: async () => {
      setError("");
      if (replaceAssetId && businessId) { await removeAsset.mutateAsync({ businessId, assetId: replaceAssetId }); setReplaceAssetId(null); }
      if (businessId) await utils.media.list.invalidate({ businessId });
    },
    onError: cause => { setError(cause.message); setReplaceAssetId(null); },
  });
  const uploadPrivate = trpc.media.uploadPrivateDocument.useMutation({
    onSuccess: async () => { setError(""); if (businessId) await utils.media.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const downloadPrivate = async (assetId: number) => {
    if (!businessId) return;
    try {
      const result = await utils.media.getPrivateDocumentUrl.fetch({ businessId, assetId });
      window.location.assign(result.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The private document could not be opened.");
    }
  };
  const chooseDocument = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !businessId) return;
    if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) {
      setError("Choose a PDF document smaller than 10 MB.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => uploadPrivate.mutate({
      businessId, fileName: file.name, contentType: "application/pdf", dataBase64: String(reader.result),
    });
    reader.onerror = () => setError("The selected document could not be read.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };
  const chooseFile = async (event: React.ChangeEvent<HTMLInputElement>, assetId?: number) => {
    const file = event.target.files?.[0];
    if (!file || !businessId) return;
    if (!file.type.startsWith("image/")) { setError("Choose a valid image file."); return; }
    setError("");
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Image compression failed.")), "image/webp", 0.82));
      if (blob.size > 5 * 1024 * 1024) throw new Error("The compressed image is still larger than 5 MB.");
      const reader = new FileReader();
      reader.onload = () => {
        setReplaceAssetId(assetId ?? null);
        upload.mutate({ businessId, purpose, fileName: file.name.replace(/\.[^.]+$/, "") + ".webp", contentType: "image/webp", dataBase64: String(reader.result) });
      };
      reader.onerror = () => setError("The selected image could not be read.");
      reader.readAsDataURL(blob);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Image preparation failed."); }
    event.target.value = "";
  };
  if (!businessId) return <div className="panel empty-state">Create a business workspace before uploading media.</div>;
  const usage = query.data?.usageBytes ?? 0, quota = query.data?.quotaBytes ?? 1;
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">BUSINESS ASSETS</span><h2>Your media library.</h2><p>Upload, replace and manage reusable images for logos, hero banners and website content.</p></div><Pill tone="green">Tenant-scoped storage</Pill></div>
    <div className="panel settings-card">
      <div className="panel-heading"><div><small className="eyebrow">UPLOAD ASSET</small><h3>Add an image</h3></div><Image size={17} /></div>
      <label>Asset purpose<select value={purpose} onChange={event => setPurpose(event.target.value as "logo" | "hero" | "website" | "document")}><option value="logo">Business logo</option><option value="hero">Hero / banner</option><option value="website">Website image</option><option value="document">Other business image</option></select></label>
      <label>Choose image<input type="file" accept="image/*" onChange={event => void chooseFile(event)} disabled={upload.isPending} /></label>
      <p className="form-hint">Images are resized to a maximum 2,000 px edge and compressed to WebP before upload. 5 MB maximum after compression.</p>
      <label>Private business document (PDF)<input type="file" accept="application/pdf,.pdf" onChange={chooseDocument} disabled={uploadPrivate.isPending} /></label>
      <p className="form-hint">Documents are stored in the private R2 bucket. Only authorized members of this business can request a five-minute download link.</p>
      <div className="media-usage"><div><strong>Storage used</strong><span>{(usage / 1048576).toFixed(1)} MB of {(quota / 1048576).toFixed(0)} MB</span></div><div className="media-usage-track"><i style={{ width: `${Math.min(100, usage / quota * 100)}%` }} /></div></div>
      {upload.isPending && <p className="form-hint">Optimizing and uploading image…</p>}{uploadPrivate.isPending && <p className="form-hint">Uploading private document…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
    <div className="panel settings-card">
      <div className="panel-heading"><div><small className="eyebrow">SAVED ASSETS</small><h3>Media library</h3></div><Pill>{query.data?.assets.length ?? 0} files</Pill></div>
      {query.isLoading ? <div className="empty-state">Loading media library…</div> : query.error ? <div className="empty-state" role="alert">{query.error.message} <Button variant="ghost" onClick={() => void query.refetch()}>Retry</Button></div> : query.data?.assets.length ? <div className="media-library-grid">{query.data.assets.map(asset => <div className="media-library-item" key={asset.id}>{asset.isPrivate ? <div className="media-private-placeholder"><FileText size={32} /><span>PRIVATE PDF</span></div> : <img src={asset.url} alt={asset.fileName} />}<div><strong>{asset.fileName}</strong><span>{asset.purpose} · {(asset.sizeBytes / 1024).toFixed(0)} KB</span><div className="media-library-actions">{asset.isPrivate ? <button type="button" onClick={() => void downloadPrivate(asset.id)}>Download securely</button> : <button type="button" onClick={() => { void navigator.clipboard.writeText(asset.url); }}>Copy URL</button>}<label className="media-replace">Replace<input type="file" accept="image/*" onChange={event => void chooseFile(event, asset.id)} /></label><button type="button" onClick={() => archive.mutate({ businessId, assetId: asset.id })}>Archive</button><button type="button" onClick={() => { if (window.confirm("Permanently delete this stored image?")) removeAsset.mutate({ businessId, assetId: asset.id }); }}>Delete</button></div></div></div>)}</div> : <div className="empty-state">No media uploaded yet.</div>}
    </div>
  </div>;
}

function TeamView({ businessId }: { businessId?: number }) {
  const query = trpc.team.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"manager" | "staff" | "viewer">("staff");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const invite = trpc.team.invite.useMutation({
    onSuccess: async () => { setEmail(""); setRole("staff"); setError(""); setNotice("Invitation sent successfully."); if (businessId) await utils.team.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const updateRole = trpc.team.updateRole.useMutation({
    onSuccess: async () => { if (businessId) await utils.team.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const updatePermissions = trpc.team.updatePermissions.useMutation({
    onSuccess: async () => { if (businessId) await utils.team.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const setMemberStatus = trpc.team.setMemberStatus.useMutation({
    onSuccess: async () => { if (businessId) await utils.team.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  const revoke = trpc.team.revokeInvitation.useMutation({
    onSuccess: async () => { if (businessId) await utils.team.list.invalidate({ businessId }); },
    onError: cause => setError(cause.message),
  });
  if (!businessId) return <div className="panel empty-state">Create a business workspace before managing its team.</div>;
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">WORKSPACE ACCESS</span><h2>Bring your team into the business.</h2><p>Invite staff using their email address and choose what level of access they receive.</p></div><Pill tone="green">Role-based access</Pill></div>
    <form className="panel inline-create-form" onSubmit={event => { event.preventDefault(); invite.mutate({ businessId, email: email.trim(), role }); }}>
      <div className="panel-heading"><div><small className="eyebrow">NEW INVITATION</small><h3>Invite a team member</h3></div><UserPlus size={17} /></div>
      <label>Email address<input type="email" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} placeholder="teammate@example.com" /></label>
      <label>Workspace role<select value={role} onChange={event => setRole(event.target.value as "manager" | "staff" | "viewer")}><option value="manager">Manager — manage day-to-day operations</option><option value="staff">Staff — work with business records</option><option value="viewer">Viewer — read-only access</option></select></label>
      <p className="metric-note">Invitations are sent by email and expire after 7 days. Staff seats are limited by your subscription plan.</p>
      {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-hint" role="status">{notice}</p>}
      <Button type="submit" variant="coral" disabled={invite.isPending}>{invite.isPending ? "Sending invitation…" : "Send invitation"}</Button>
    </form>
    <div className="panel admin-record-panel">
      <div className="panel-heading"><div><small className="eyebrow">WORKSPACE MEMBERS</small><h3>People with access</h3></div><Pill>{(query.data?.members.length ?? 0) + (query.data?.owner ? 1 : 0)} members</Pill></div>
      {query.isLoading ? <div className="empty-state">Loading team…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : <>
        {query.data?.owner && <div className="admin-record-row"><div className="tenant-avatar">{(query.data.owner.name || "O").slice(0,2).toUpperCase()}</div><div><strong>{query.data.owner.name || "Business owner"}</strong><span>{query.data.owner.email || "Owner account"}</span></div><Pill tone="green">Owner</Pill></div>}
        {query.data?.members.map(member => <div className="admin-record-row" key={member.id}>
          <div className="tenant-avatar">{(member.name || member.email || "S").slice(0,2).toUpperCase()}</div><div><strong>{member.name || member.email}</strong><span>{member.email} · Joined {new Date(member.createdAt).toLocaleDateString("en-NG")} · {member.status}</span></div>
          <select aria-label={"Role for " + (member.email || member.name || "member")} value={member.role} disabled={updateRole.isPending || member.status !== "active"} onChange={event => updateRole.mutate({ businessId, memberId: member.id, role: event.target.value as "manager" | "staff" | "viewer" })}><option value="manager">Manager</option><option value="staff">Staff</option><option value="viewer">Viewer</option></select>
          <details className="team-permissions"><summary>Module permissions</summary><div className="team-permissions-grid">{["products","orders","customers","bookings","inventory","storefront","team","analytics","settings","media","assistant","communications","payments","delivery","billing","support","notifications"].map(module => <div className="team-permission-module" key={module}><strong>{module[0].toUpperCase()+module.slice(1)}</strong><label><span>View</span><input type="checkbox" aria-label={module+" read access"} checked={member.permissions?.[module]?.read ?? true} onChange={event => { const current = member.permissions ?? {}; const existing = current[module] ?? {}; const read = event.target.checked; updatePermissions.mutate({ businessId, memberId: member.id, permissions: { ...current, [module]: { ...existing, read, ...(read ? {} : { write: false }) } } }); }} /></label><label><span>Edit</span><input type="checkbox" aria-label={module+" write access"} checked={member.permissions?.[module]?.write ?? (member.role !== "viewer")} disabled={member.permissions?.[module]?.read === false} onChange={event => { const current = member.permissions ?? {}; const existing = current[module] ?? {}; const write = event.target.checked; updatePermissions.mutate({ businessId, memberId: member.id, permissions: { ...current, [module]: { ...existing, read: true, write } } }); }} /></label></div>)}</div></details><Button variant="ghost" disabled={setMemberStatus.isPending} onClick={() => { const next = member.status === "active" ? "inactive" : "active"; if (window.confirm(next === "inactive" ? "Deactivate this person’s workspace access?" : "Restore this person’s workspace access?")) setMemberStatus.mutate({ businessId, memberId: member.id, status: next }); }}>{member.status === "active" ? "Deactivate" : "Reactivate"}</Button>
        </div>)}
        {query.data?.invitations.length ? <><div className="panel-heading"><div><small className="eyebrow">WAITING FOR ACCEPTANCE</small><h3>Pending invitations</h3></div><Pill>{query.data.invitations.length} pending</Pill></div>{query.data.invitations.map(item => <div className="admin-record-row" key={item.id}><div className="tenant-avatar"><Send size={15} /></div><div><strong>{item.invitedEmail}</strong><span>{item.role} · Expires {new Date(item.expiresAt).toLocaleDateString("en-NG")}</span></div><Button variant="ghost" onClick={() => revoke.mutate({ businessId, invitationId: item.id })}>Revoke</Button></div>)}</> : null}
        {!query.data?.members.length && !query.data?.invitations.length && <div className="empty-state">No team members yet. Invite someone to help run this business.</div>}
      </>}
    </div>
  </div>;
}

function SupportView({ businessId }: { businessId?: number }) {
  const query = trpc.support.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<"low" | "normal" | "high">("normal");
  const [error, setError] = useState("");
  const create = trpc.support.create.useMutation({
    onSuccess: async () => {
      if (businessId) await utils.support.list.invalidate({ businessId });
      setSubject(""); setMessage(""); setPriority("normal"); setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (businessId) create.mutate({ businessId, subject: subject.trim(), message: message.trim(), priority });
  };
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">HELP & SUPPORT</span><h2>Talk to the NaijaShop team.</h2><p>Send a support request and follow its progress from your workspace.</p></div><Pill tone="blue">Platform support</Pill></div>
    {!businessId ? <div className="panel empty-state">Create a business workspace before contacting support.</div> : <>
      <form className="panel inline-create-form" onSubmit={submit}>
        <label>Subject<input required minLength={4} maxLength={180} value={subject} onChange={event => setSubject(event.target.value)} placeholder="What do you need help with?" /></label>
        <label>Message<textarea required minLength={10} maxLength={5000} rows={5} value={message} onChange={event => setMessage(event.target.value)} placeholder="Describe the issue and what you have tried." /></label>
        <label>Priority<select value={priority} onChange={event => setPriority(event.target.value as "low" | "normal" | "high")}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" variant="coral" disabled={create.isPending}>{create.isPending ? "Submitting…" : "Submit support request"}</Button>
      </form>
      <div className="panel admin-record-panel">
        <div className="panel-heading"><div><small className="eyebrow">YOUR REQUESTS</small><h3>Support history</h3></div><Pill>{query.data?.length ?? 0} tickets</Pill></div>
        {query.isLoading ? <div className="empty-state">Loading support history…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(ticket => <div className="admin-record-row" key={ticket.id}>
          <div className="tenant-avatar"><LifeBuoy size={16} /></div><div><strong>{ticket.subject}</strong><span>{ticket.priority} priority · {new Date(ticket.createdAt).toLocaleString("en-NG")}</span><p>{ticket.message}</p>{ticket.adminReply && <p><b>NaijaShop reply:</b> {ticket.adminReply}</p>}</div><Pill tone={ticket.status === "resolved" || ticket.status === "closed" ? "green" : "coral"}>{ticket.status.replaceAll("_", " ")}</Pill>
        </div>) : <div className="empty-state">You have not submitted a support request yet.</div>}
      </div>
    </>}
  </div>;
}

function CustomersView({ businessId }: { businessId?: number }) {
  const query = trpc.customers.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [email, setEmail] = useState(""), [phone, setPhone] = useState(""), [error, setError] = useState("");
  const create = trpc.customers.create.useMutation({
    onSuccess: async () => { if (businessId) await utils.customers.list.invalidate({ businessId }); setOpen(false); setName(""); setEmail(""); setPhone(""); setError(""); },
    onError: mutationError => setError(mutationError.message),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); if (businessId) create.mutate({ businessId, name: name.trim(), email: email.trim() || undefined, phone: phone.trim() || undefined }); };
  const demo = [
    { name: "Adaeze Okafor", email: "adaeze@hey.com", orders: 4, spent: "₦284,500", tag: "Repeat buyer", avatar: "AO" },
    { name: "Femi Adebayo", email: "femi@studio.ng", orders: 2, spent: "₦96,000", tag: "WhatsApp", avatar: "FA" },
    { name: "Tomiwa Bello", email: "tomiwa@bello.co", orders: 7, spent: "₦412,700", tag: "VIP", avatar: "TB" },
    { name: "Chioma Nwosu", email: "chioma@gmail.com", orders: 1, spent: "₦9,500", tag: "New", avatar: "CN" },
  ];
  const saved = query.data ?? [];
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">RELATIONSHIPS</span><h2>Customers</h2><p>See who is coming back — and who needs a nudge.</p></div><Button variant="secondary" onClick={() => setOpen(value => !value)}><Plus size={15} /> Add customer</Button></div>
    {open && <form className="panel inline-create-form" onSubmit={submit}>
      <label>Customer name<input required maxLength={160} value={name} onChange={event => setName(event.target.value)} /></label>
      <label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label>Phone<input maxLength={32} value={phone} onChange={event => setPhone(event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button type="submit" variant="coral" disabled={!businessId || create.isPending}>{create.isPending ? "Saving…" : "Save customer"}</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
      {!businessId && <p className="form-hint">Create a business workspace to save real customer records.</p>}
    </form>}
    <div className="subview-stats"><div><span>Total customers</span><strong>{businessId ? saved.length : 864}</strong></div><div><span>Repeat rate</span><strong className="green-text">{businessId ? "—" : "42.8%"}</strong></div><div><span>Avg. lifetime value</span><strong>{businessId ? "—" : "₦82,400"}</strong></div><div><span>Data source</span><strong>{businessId ? "Database" : "Demo"}</strong></div></div>
    <div className="panel customer-table"><div className="customer-row table-head"><span>CUSTOMER</span><span>EMAIL</span><span>PHONE / ORDERS</span><span>TYPE</span></div>
      {query.isLoading && businessId ? <div className="empty-state" role="status">Loading customers…</div> : query.error && businessId ? <div className="empty-state" role="alert">Could not load customers: {query.error.message} <Button variant="ghost" onClick={() => void query.refetch()}>Retry</Button></div> : businessId && saved.length ? saved.map(customer => <div className="customer-row" key={customer.id}>
        <div className="customer-cell"><div className="customer-initials">{customer.name.split(" ").map(part => part[0]).join("").slice(0,2).toUpperCase()}</div><div><strong>{customer.name}</strong></div></div>
        <span>{customer.email ?? "—"}</span><span>{customer.phone ?? "—"}</span><Pill>Customer</Pill>
      </div>) : businessId ? <div className="empty-state">No customers have been added to this business yet.</div> : demo.map(customer => <div className="customer-row" key={customer.email}>
        <div className="customer-cell"><div className="customer-initials">{customer.avatar}</div><div><strong>{customer.name}</strong><span>{customer.email}</span></div></div>
        <span>{customer.orders} orders</span><strong>{customer.spent}</strong><Pill tone={customer.tag === "VIP" ? "coral" : "neutral"}>{customer.tag}</Pill>
      </div>)}
    </div>
  </div>;
}
function AnalyticsView({ businessId }: { businessId?: number }) {
  const query = trpc.orders.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const orders = query.data ?? [];
  const paidOrders = orders.filter(order => order.paymentStatus === "paid");
  const paidRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total), 0);
  const unitsSold = paidOrders.reduce((sum, order) => sum + order.items.reduce((lineSum, item) => lineSum + item.quantity, 0), 0);
  const productSales = new Map<string, { units: number; revenue: number }>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const current = productSales.get(item.productName) ?? { units: 0, revenue: 0 };
      current.units += item.quantity;
      current.revenue += Number(item.lineTotal);
      productSales.set(item.productName, current);
    }
  }
  const bestSellers = [...productSales.entries()].sort((left, right) => right[1].units - left[1].units).slice(0, 8);
  const legacyPaidOrders = paidOrders.filter(order => order.items.length === 0).length;
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">SIGNALS</span><h2>Analytics that help you act.</h2><p>Product performance is calculated from recorded items in paid orders.</p></div><Pill tone="blue">{businessId ? "Database records" : "No business selected"}</Pill></div>
    {!businessId ? <div className="panel empty-state">Create or select a business workspace to see its recorded analytics.</div> : query.isLoading ? <div className="panel empty-state" role="status">Loading recorded sales…</div> : query.error ? <div className="panel empty-state" role="alert">Could not load analytics: {query.error.message} <Button onClick={() => void query.refetch()}>Try again</Button></div> : <>
      <div className="metrics-grid analytics-metrics">
        <MetricCard label="Recorded paid revenue" value={formatNaira(paidRevenue)} note="Includes delivery fees" tone="coral" />
        <MetricCard label="Paid orders" value={String(paidOrders.length)} note="Orders marked paid" />
        <MetricCard label="Products sold" value={unitsSold.toLocaleString("en-NG")} note="Units in paid orders" tone="green" />
        <MetricCard label="Products represented" value={String(productSales.size)} note="Distinct product names" />
      </div>
      <div className="analytics-grid">
        <div className="panel bestsellers"><div className="panel-heading"><div><small className="eyebrow">PRODUCT MOMENTUM</small><h3>Best sellers</h3></div><BarChart3 size={16} /></div>
          {bestSellers.length ? bestSellers.map(([name, stats], index) => <div className="best-row" key={name}><span className="rank">{String(index + 1).padStart(2, "0")}</span><div><strong>{name}</strong><span>{stats.units.toLocaleString("en-NG")} units sold</span></div><strong>{formatNaira(stats.revenue)}</strong></div>) : <div className="empty-state">No paid order line items have been recorded yet. Best sellers will appear after an order containing saved products is marked paid.</div>}
        </div>
        <div className="panel bestsellers"><div className="panel-heading"><div><small className="eyebrow">DATA COVERAGE</small><h3>What these numbers include</h3></div><FileText size={16} /></div>
          <div className="context-row"><span className="context-icon c-0"><Check size={13} /></span><span>{paidOrders.length} paid orders in the current record set</span></div>
          <div className="context-row"><span className="context-icon c-1"><Check size={13} /></span><span>{unitsSold} units from saved order line items</span></div>
          <div className="context-row"><span className="context-icon c-2"><Check size={13} /></span><span>{legacyPaidOrders} older paid orders have no item breakdown and are excluded from product rankings</span></div>
          <p className="form-hint">This view does not estimate gross profit, repeat purchase rate or growth trends because the required cost and historical time-series records are not yet available.</p>
        </div>
      </div>
    </>}
  </div>;
}
function PaymentsView({ businessId }: { businessId?: number }) {
  const config = trpc.payments.paystackConfig.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const history = trpc.payments.list.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const summary = trpc.payments.financialSummary.useQuery({ businessId: businessId ?? 0 }, { enabled: Boolean(businessId) });
  const utils = trpc.useUtils();
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [error, setError] = useState("");
  const refund = trpc.payments.refund.useMutation({
    onSuccess: async () => {
      if (!businessId) return;
      await Promise.all([utils.payments.list.invalidate({ businessId }), utils.payments.refunds.invalidate({ businessId }), utils.payments.financialSummary.invalidate({ businessId })]);
      setError("");
    },
    onError: mutationError => setError(mutationError.message),
  });
  useEffect(() => { if (config.data?.publicKey) setPublicKey(config.data.publicKey); }, [config.data?.publicKey]);
  const save = trpc.payments.configurePaystack.useMutation({
    onSuccess: async () => {
      setSecretKey(""); setError("");
      if (businessId) await utils.payments.paystackConfig.invalidate({ businessId });
    },
    onError: mutationError => setError(mutationError.message),
  });
  const disable = trpc.payments.disablePaystack.useMutation({
    onSuccess: async () => { if (businessId) await utils.payments.paystackConfig.invalidate({ businessId }); },
    onError: mutationError => setError(mutationError.message),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (businessId) save.mutate({ businessId, publicKey: publicKey.trim(), secretKey: secretKey.trim() });
  };
  const mode = config.data?.publicKey?.startsWith("pk_live_") ? "Live" : "Test";
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">PAYMENT COLLECTION</span><h2>Connect your payment account.</h2><p>Customers pay directly into your business’s Paystack account. NaijaShop does not collect or hold sale proceeds.</p></div><Pill tone={config.data?.enabled ? "green" : "coral"}>{config.data?.enabled ? "Paystack " + mode + " mode" : "Not connected"}</Pill></div>
    {config.isLoading || history.isLoading || summary.isLoading ? <div className="panel empty-state" role="status">Loading payment account and transaction records…</div> : config.error || history.error || summary.error ? <div className="panel empty-state" role="alert">Could not load payment information: {(config.error || history.error || summary.error)?.message} <Button onClick={() => void Promise.all([config.refetch(), history.refetch(), summary.refetch()])}>Try again</Button></div> : !businessId ? <div className="panel empty-state">Create a business workspace before connecting payments.</div> : <>
      <div className="panel settings-card payment-connection-card">
        <div className="panel-heading"><div><small className="eyebrow">PAYSTACK</small><h3>{config.data?.enabled ? "Account connected" : "Connect merchant account"}</h3></div><WalletCards size={18} /></div>
        <p className="form-hint">Use the public and secret keys from this business’s Paystack dashboard. Test keys and live keys must match. The secret key is encrypted on the server and is never returned to the browser.</p>
        <form onSubmit={submit}>
          <label>Public key<input required autoComplete="off" value={publicKey} onChange={event => setPublicKey(event.target.value)} placeholder="pk_test_…" /></label>
          <label>Secret key<input required autoComplete="new-password" type="password" value={secretKey} onChange={event => setSecretKey(event.target.value)} placeholder={config.data?.configured ? "Enter a new key to rotate the saved key" : "sk_test_…"} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions"><Button type="submit" variant="coral" disabled={save.isPending || !publicKey.trim() || !secretKey.trim()}>{save.isPending ? "Encrypting…" : config.data?.configured ? "Update Paystack keys" : "Connect Paystack"}</Button>{config.data?.enabled && <Button type="button" variant="ghost" onClick={() => disable.mutate({ businessId })} disabled={disable.isPending}>{disable.isPending ? "Disconnecting…" : "Disable payments"}</Button>}</div>
        </form>
        <small className="chat-disclaimer"><LockKeyhole size={11} /> Requires PAYMENT_ENCRYPTION_KEY to be configured on the application server. Configure Paystack webhook URL as /api/webhooks/paystack.</small>
      </div>
      <div className="dashboard-stats payment-finance-stats">
        <div className="stat-card"><small>GROSS COLLECTED</small><strong>{formatNaira(Number(summary.data?.grossCollected ?? 0))}</strong></div>
        <div className="stat-card"><small>REFUNDS</small><strong>{formatNaira(Number(summary.data?.refundsInProgressOrCompleted ?? 0))}</strong></div>
        <div className="stat-card"><small>PENDING PAYMENTS</small><strong>{formatNaira(Number(summary.data?.pendingPayments ?? 0))}</strong></div>
        <div className="stat-card"><small>NET AFTER REFUNDS</small><strong>{formatNaira(Number(summary.data?.netAfterRefunds ?? 0))}</strong></div>
      </div>
      <div className="panel full-orders-panel">
        <div className="panel-heading"><div><small className="eyebrow">PAYMENT RECORDS</small><h3>Recent transactions</h3></div></div>
        {history.isLoading ? <div className="empty-state">Loading payments…</div> : history.data?.length ? <div className="orders-table">
          <div className="order-row table-head"><span>REFERENCE</span><span>ORDER</span><span>PROVIDER</span><span>AMOUNT</span><span>STATUS</span><span /></div>
          {history.data.map(payment => <div className="order-row" key={payment.id}><span className="order-id">{payment.reference}<small>{new Date(payment.createdAt).toLocaleString("en-NG")}</small></span><span>#{payment.orderId}</span><span>{payment.provider}</span><strong>{formatNaira(Number(payment.amount))}</strong><Pill tone={payment.status === "paid" ? "green" : payment.status === "failed" ? "coral" : "blue"}>{payment.status}</Pill>{payment.status === "paid" ? <Button variant="ghost" disabled={refund.isPending} onClick={() => { if (window.confirm("Issue a full refund for this payment through Paystack?")) refund.mutate({ businessId: businessId!, paymentId: payment.id }); }}>Refund</Button> : <span />}</div>)}
        </div> : <div className="empty-state">No payment attempts have been recorded yet.</div>}
      </div>
    </>}
  </div>;
}

function AccountView() {
  const auth = trpc.auth.me.useQuery();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaSecret, setMfaSecret] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (auth.data?.name) setName(auth.data.name); }, [auth.data?.name]);
  const profile = trpc.auth.updateProfile.useMutation({
    onSuccess: async () => { setNotice("Account profile saved."); setError(""); await utils.auth.me.invalidate(); },
    onError: cause => setError(cause.message),
  });
  const password = trpc.auth.changePassword.useMutation({
    onSuccess: () => setLocation("/login?session=revoked"),
    onError: cause => setError(cause.message),
  });
  const [, setLocation] = useLocation();
  const logout = trpc.auth.logout.useMutation({ onSuccess: () => setLocation("/login") });
  const logoutAll = trpc.auth.logoutAll.useMutation({ onSuccess: () => setLocation("/login") });
  if (auth.isLoading) return <div className="panel empty-state" role="status">Loading account security settings…</div>;
  if (auth.error) return <div className="panel empty-state" role="alert">Could not load your account: {auth.error.message} <Button onClick={() => void auth.refetch()}>Try again</Button></div>;
  if (!auth.data) return <AuthPage initialMode="login" />;
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">PERSONAL ACCOUNT</span><h2>Account and security.</h2><p>Manage the account you use to access your NaijaShop workspaces.</p></div><Pill tone="green">Private account</Pill></div>
    <form className="panel settings-card" onSubmit={event => { event.preventDefault(); profile.mutate({ name: name.trim() }); }}>
      <div className="panel-heading"><div><small className="eyebrow">PROFILE</small><h3>Your details</h3></div><Users size={16} /></div>
      <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={event => setName(event.target.value)} /></label>
      <label>Email address<input value={auth.data?.email ?? ""} readOnly /></label>
      <p className="form-hint">To change your login email, confirm ownership of the new address.</p>
      <label>New email address<input type="email" required value={newEmail} onChange={event => setNewEmail(event.target.value)} placeholder="you@example.com" /></label>
      <label>Current password<input type="password" required value={emailPassword} onChange={event => setEmailPassword(event.target.value)} /></label>
      <Button type="button" variant="ghost" disabled={securityBusy || !newEmail || !emailPassword} onClick={async () => { setSecurityBusy(true); setEmailNotice(""); try { const response = await fetch("/api/auth/email-change/request", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ email: newEmail, password: emailPassword }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not request email change."); setEmailNotice(data.message || "Check your new email for a confirmation link."); setNewEmail(""); setEmailPassword(""); } catch (cause) { setEmailNotice(cause instanceof Error ? cause.message : "Email change failed."); } finally { setSecurityBusy(false); } }}>Send verification link</Button>{emailNotice && <p className="form-hint" role="status">{emailNotice}</p>}
      <Button type="submit" variant="coral" disabled={profile.isPending}>{profile.isPending ? "Saving…" : "Save profile"}</Button>
    </form>
    <form className="panel settings-card" onSubmit={event => { event.preventDefault(); setError(""); setNotice(""); if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; } password.mutate({ currentPassword, newPassword }); }}>
      <div className="panel-heading"><div><small className="eyebrow">SECURITY</small><h3>Change password</h3></div><LockKeyhole size={16} /></div>
      <label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} /></label>
      <label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={newPassword} onChange={event => setNewPassword(event.target.value)} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>
      <p className="form-hint">Use at least 12 characters. Your password is stored as a salted scrypt hash.</p>
      {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-hint">{notice}</p>}
      <Button type="submit" variant="coral" disabled={password.isPending}>{password.isPending ? "Updating…" : "Change password"}</Button>
    </form>
    <div className="panel settings-card">
      <div className="panel-heading"><div><small className="eyebrow">MULTI-FACTOR AUTHENTICATION</small><h3>{auth.data?.mfaEnabled ? "Authenticator enabled" : "Protect your account"}</h3></div><ShieldCheck size={16} /></div>
      <p className="form-hint">Use an authenticator app with time-based one-time passwords. Recovery codes are shown once when you enable it.</p>
      {!auth.data?.mfaEnabled ? <>
        <label>Current password to enable MFA<input type="password" value={mfaPassword} onChange={event => setMfaPassword(event.target.value)} /></label><Button variant="ghost" disabled={securityBusy || !mfaPassword} onClick={async () => { setSecurityBusy(true); setEmailNotice(""); try { const response = await fetch("/api/auth/mfa/setup", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ password: mfaPassword }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "MFA setup failed."); setMfaSecret(data.secret); } catch (cause) { setEmailNotice(cause instanceof Error ? cause.message : "MFA setup failed."); } finally { setSecurityBusy(false); } }}>Set up authenticator</Button>
        {mfaSecret && <><p className="form-hint">Add this key manually in your authenticator app: <strong>{mfaSecret}</strong></p><label>6-digit authenticator code<input inputMode="numeric" maxLength={6} value={mfaCode} onChange={event => setMfaCode(event.target.value.replace(/\D/g, ""))} /></label><Button variant="coral" disabled={securityBusy || mfaCode.length !== 6} onClick={async () => { setSecurityBusy(true); try { const response = await fetch("/api/auth/mfa/enable", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ code: mfaCode }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not enable MFA."); setRecoveryCodes(data.recoveryCodes || []); setMfaSecret(""); setMfaCode(""); setMfaPassword(""); await utils.auth.me.invalidate(); } catch (cause) { setEmailNotice(cause instanceof Error ? cause.message : "MFA activation failed."); } finally { setSecurityBusy(false); } }}>Confirm and enable MFA</Button></>}
      </> : <>
        <label>Current password<input type="password" value={mfaPassword} onChange={event => setMfaPassword(event.target.value)} /></label><label>Authenticator or recovery code<input value={mfaCode} onChange={event => setMfaCode(event.target.value)} /></label>
        <Button variant="ghost" disabled={securityBusy || !mfaPassword || !mfaCode} onClick={async () => { setSecurityBusy(true); try { const response = await fetch("/api/auth/mfa/disable", { method: "POST", headers: { "content-type": "application/json" }, credentials: "include", body: JSON.stringify({ password: mfaPassword, code: mfaCode }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not disable MFA."); window.location.assign("/login"); } catch (cause) { setEmailNotice(cause instanceof Error ? cause.message : "MFA update failed."); } finally { setSecurityBusy(false); } }}>Disable MFA</Button>
      </>}
      {recoveryCodes.length > 0 && <div><strong>Save these recovery codes now. Each can be used once.</strong><ul>{recoveryCodes.map(code => <li key={code}><code>{code}</code></li>)}</ul><Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(recoveryCodes.join("\\n")); }}>Copy recovery codes</Button></div>}
      {emailNotice && <p className="form-hint" role="status">{emailNotice}</p>}
    </div>
    <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">SESSION</small><h3>Sign out</h3></div><LockKeyhole size={16} /></div><p className="form-hint">Sign out of this browser when you are finished.</p><Button variant="ghost" onClick={() => logout.mutate()} disabled={logout.isPending}>{logout.isPending ? "Signing out…" : "Sign out"}</Button><Button variant="ghost" onClick={() => { if (window.confirm("Sign out of all devices? You will need to log in again here.")) logoutAll.mutate(); }} disabled={logoutAll.isPending}>{logoutAll.isPending ? "Revoking sessions…" : "Sign out of all devices"}</Button></div>
  </div>;
}

function SettingsView({ business }: { business?: {
  id: number; name: string; slug: string; businessType: string | null; description: string | null;
  operatingInfo: Record<string, unknown>; serviceLocations: Array<{ name: string; address: string; city?: string; state?: string; phone?: string; active: boolean }>;
  contactEmail: string | null; phone: string | null; address: string | null; city: string | null; state: string | null; timezone: string; currency: string;
} }) {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [description, setDescription] = useState("");
  const [operatingDetails, setOperatingDetails] = useState("");
  const [serviceLocationsText, setServiceLocationsText] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!business) return;
    setName(business.name); setBusinessType(business.businessType ?? "");
    setDescription(business.description ?? "");
    setOperatingDetails(typeof business.operatingInfo?.notes === "string" ? business.operatingInfo.notes : "");
    setServiceLocationsText((business.serviceLocations ?? []).map(location => [
      location.name, location.address, location.city ?? "", location.state ?? "", location.phone ?? "",
    ].join(" | ")).join("\n"));
    setContactEmail(business.contactEmail ?? ""); setPhone(business.phone ?? "");
    setAddress(business.address ?? ""); setCity(business.city ?? ""); setState(business.state ?? "");
    setTimezone(business.timezone);
  }, [business?.id, business?.name, business?.businessType, business?.description, business?.operatingInfo, business?.serviceLocations, business?.contactEmail, business?.phone, business?.address, business?.city, business?.state, business?.timezone]);
  const update = trpc.businesses.update.useMutation({
    onSuccess: async () => {
      setNotice("Business profile saved."); setError("");
      await utils.businesses.list.invalidate();
    },
    onError: mutationError => setError(mutationError.message),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!business) return;
    setNotice(""); setError("");
    const locationLines = serviceLocationsText.split("\n").map(line => line.trim()).filter(Boolean);
    if (locationLines.some(line => {
      const [locationName, locationAddress] = line.split("|").map(value => value.trim());
      return !locationName || !locationAddress;
    })) {
      setError("Each service location needs a name and address separated by |.");
      return;
    }
    const serviceLocations = locationLines.map(line => {
      const [locationName, locationAddress, locationCity, locationState, locationPhone] = line.split("|").map(value => value.trim());
      return { name: locationName, address: locationAddress, ...(locationCity ? { city: locationCity } : {}), ...(locationState ? { state: locationState } : {}), ...(locationPhone ? { phone: locationPhone } : {}), active: true };
    });
    update.mutate({
      businessId: business.id, name: name.trim(), businessType: businessType.trim() || undefined,
      description: description.trim() || null, operatingInfo: { notes: operatingDetails.trim() },
      serviceLocations, contactEmail: contactEmail.trim() || null, phone: phone.trim() || null,
      address: address.trim() || null, city: city.trim() || null, state: state.trim() || null,
      timezone: timezone.trim(), currency: "NGN",
    });
  };
  if (!business) return <div className="panel empty-state">Create or select a business before changing its settings.</div>;
  return <div className="subview">
    <div className="subview-head"><div><span className="eyebrow">BUSINESS CONTROL ROOM</span><h2>Business settings</h2><p>Manage the business profile used across your workspace and customer-facing store.</p></div></div>
    <form className="settings-grid" onSubmit={submit}>
      <div className="panel settings-card">
        <div className="panel-heading"><div><small className="eyebrow">BUSINESS PROFILE</small><h3>Business identity</h3></div><Palette size={16} /></div>
        <label>Business name<input required minLength={2} maxLength={160} value={name} onChange={event => setName(event.target.value)} /></label>
        <label>Business type<input maxLength={120} value={businessType} onChange={event => setBusinessType(event.target.value)} placeholder="e.g. Footwear retailer, salon, restaurant" /></label>
        <label>Business description<textarea maxLength={2000} rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder="What does your business offer? Who do you serve?" /></label>
        <label>Operating information<textarea maxLength={2000} rows={4} value={operatingDetails} onChange={event => setOperatingDetails(event.target.value)} placeholder="Opening hours, appointment rules, delivery days or service notes." /></label>
        <label>Additional service locations<textarea maxLength={4000} rows={4} value={serviceLocationsText} onChange={event => setServiceLocationsText(event.target.value)} placeholder={"One location per line: Location name | street address | city | state | phone"} /></label>
        <p className="form-hint">Add one location per line using: name | address | city | state | phone. Leave blank if you operate from one address.</p>
        <label>Business contact email<input type="email" maxLength={320} value={contactEmail} onChange={event => setContactEmail(event.target.value)} placeholder="hello@yourbusiness.ng" /></label>
        <label>Business phone<input type="tel" maxLength={32} value={phone} onChange={event => setPhone(event.target.value)} placeholder="+234…" /></label>
        <label>Street address<input maxLength={255} value={address} onChange={event => setAddress(event.target.value)} placeholder="Street and number" /></label>
        <div className="form-line"><label>City<input maxLength={120} value={city} onChange={event => setCity(event.target.value)} /></label><label>State<input maxLength={120} value={state} onChange={event => setState(event.target.value)} placeholder="Lagos" /></label></div>
        <label>Store address<div className="input-with-suffix"><input value={business.slug} readOnly /><span>Public slug</span></div></label>
        <p className="form-hint">Your public store URL is /store/{business.slug}. The slug stays stable when you rename the business.</p>
      </div>
      <div className="panel settings-card">
        <div className="panel-heading"><div><small className="eyebrow">REGIONAL SETTINGS</small><h3>Time and currency</h3></div><Globe2 size={16} /></div>
        <label>Timezone<input required maxLength={64} value={timezone} onChange={event => setTimezone(event.target.value)} placeholder="Africa/Lagos" /></label>
        <p className="form-hint">Use an IANA timezone such as Africa/Lagos or Europe/London. This controls business-day analytics and booking dates.</p>
        <label>Business currency<input value="NGN · Nigerian naira" readOnly /></label>
        <p className="form-hint">NGN is the current supported currency for Nigerian pilot businesses.</p>
      </div>
      <div className="settings-save-row">
        {notice && <p className="form-hint">{notice}</p>}{error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" variant="coral" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save business settings"}</Button>
      </div>
    </form>
    <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">DELIVERY & PAYMENTS</small><h3>Connected operations</h3></div><Settings2 size={16} /></div><p className="form-hint">Payment account connection is managed in Payments. Delivery rates and shipment tracking will appear here after a supported delivery provider is connected; no delivery fee is currently assumed or simulated.</p></div>
  </div>;
}
function Storefront() {
  const [path, setLocation] = useLocation();
  const slug = path.split("/")[2] ?? "";
  const store = trpc.storefront.get.useQuery({ slug }, { enabled: Boolean(slug), retry: false });
  const utils = trpc.useUtils();
  const [cart, setCart] = useState<Array<{ productId: number; quantity: number; options?: Record<string, string> }>>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [variantProductId, setVariantProductId] = useState<number | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"delivery" | "pickup">("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("");
  const [deliveryState, setDeliveryState] = useState("");
  const [deliveryPostalCode, setDeliveryPostalCode] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [notes, setNotes] = useState("");
  const [orderResult, setOrderResult] = useState<{ orderNumber: string; total: string; message: string } | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const checkout = trpc.storefront.createOrder.useMutation({
    onSuccess: result => {
      setOrderResult({ orderNumber: result.orderNumber, total: result.total, message: result.message });
      setCart([]);
      setCheckoutError("");
      void utils.storefront.get.invalidate({ slug });
    },
    onError: error => setCheckoutError(error.message),
  });
  const products = store.data?.products ?? [];
  const variantProduct = products.find(product => product.id === variantProductId);
  const cartLines = cart.map(line => ({ ...line, product: products.find(product => product.id === line.productId) }))
    .filter((line): line is typeof line & { product: NonNullable<typeof line.product> } => Boolean(line.product));
  const total = cartLines.reduce((sum, line) => sum + Math.round(Number(line.product.price) * 100) * line.quantity, 0) / 100;
  const addToCart = (productId: number, options: Record<string, string> = {}) => {
    const product = products.find(item => item.id === productId);
    if (!product || product.stockQuantity <= 0) return;
    const key = JSON.stringify(Object.entries(options).sort(([a], [b]) => a.localeCompare(b)));
    setCart(current => {
      const totalInCart = current.filter(line => line.productId === productId).reduce((sum, line) => sum + line.quantity, 0);
      if (totalInCart >= product.stockQuantity) return current;
      const existing = current.find(line => line.productId === productId &&
        JSON.stringify(Object.entries(line.options ?? {}).sort(([a], [b]) => a.localeCompare(b))) === key);
      if (existing) return current.map(line => line === existing ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { productId, quantity: 1, options }];
    });
  };
  const beginAdd = (productId: number) => {
    const product = products.find(item => item.id === productId);
    if (!product || product.stockQuantity <= 0) return;
    if (product.options.length) {
      setVariantProductId(productId);
      setSelectedOptions(Object.fromEntries(product.options.map(group => [group.name, group.values[0] ?? ""])));
    } else addToCart(productId);
  };
  const submitOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!slug || !cart.length) return;
    setCheckoutError("");
    checkout.mutate({
      slug, customerName: customerName.trim(), customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(), fulfillmentMethod,
      shippingAddress: fulfillmentMethod === "delivery" ? {
        recipientName: customerName.trim(), phone: customerPhone.trim(),
        email: customerEmail.trim() || null, address: deliveryAddress.trim(),
        city: deliveryCity.trim(), state: deliveryState.trim(),
        postalCode: deliveryPostalCode.trim(), country: "Nigeria" as const,
      } : undefined,
      deliveryInstructions: deliveryInstructions.trim() || undefined,
      notes: notes.trim() || undefined, items: cart,
    });
  };

  if (store.isLoading) return <div className="auth-loading">Loading storefront…</div>;
  if (store.error || !store.data) return <div className="auth-loading"><div><h2>Storefront unavailable</h2><p>{store.error?.message || "This business has not published a storefront."}</p><Button variant="coral" onClick={() => setLocation("/")}>Back to NaijaShop</Button></div></div>;

  const business = store.data.business;
  const config = store.data.settings;
  return <div className="storefront-page" data-template={(config.templateId || "").split("-").pop() || "starter"} data-font={config.fontFamily ?? "serif"} style={{ "--store-primary": config.primaryColor, "--store-accent": config.accentColor, fontFamily: config.fontFamily === "sans" ? "Arial, sans-serif" : config.fontFamily === "display" ? "Arial Black, sans-serif" : "Georgia, serif" } as React.CSSProperties}>
    {config.showAnnouncement !== false && <div className="storefront-topline"><span>{config.announcement || business.name}</span><span>Secure order request · No online payment collected here</span></div>}
    <header className="storefront-nav">
      <button className="store-brand" onClick={() => setLocation("/store/" + slug)}>{config.logoUrl ? <img src={config.logoUrl} alt={business.name} /> : business.name}<small>{business.businessType || business.industryId.replaceAll("-", " ")}</small></button>
      <nav>{config.showProducts !== false && <a href="#store-products">Products</a>}{config.showAbout !== false && <a href="#store-about">About</a>}{config.showContact !== false && <a href="#store-contact">Contact</a>}</nav>
      <div className="store-nav-actions"><button onClick={() => setCheckoutOpen(true)} className="cart-btn"><ShoppingBag size={17} /> <span>{cart.reduce((sum, line) => sum + line.quantity, 0)}</span></button></div>
    </header>
    <main>
      <section className="storefront-hero" data-hero-layout={config.heroLayout ?? "split"} style={{ fontFamily: config.fontFamily === "serif" ? "Georgia, serif" : config.fontFamily === "display" ? "Arial Black, sans-serif" : "Arial, sans-serif" }}>
        <div className="storefront-hero-copy"><small>{business.industryId.replaceAll("-", " ").toUpperCase()}</small><h1>{config.heroTitle}</h1><p>{config.heroSubtitle || config.description}</p><Button variant="dark" onClick={() => document.getElementById(config.showProducts !== false ? "store-products" : config.showAbout !== false ? "store-about" : "store-contact")?.scrollIntoView({ behavior: "smooth" })}>{config.ctaLabel || "Explore products"} <ArrowUpRight size={16} /></Button><div className="hero-detail"><span><ShieldCheck size={14} /> Direct from the business</span><span><Zap size={14} /> Nigeria-first commerce</span></div></div>
        <div className="storefront-hero-art">{config.heroImageUrl ? <img src={config.heroImageUrl} alt={business.name} /> : <div className="hero-art-circle">NAIJA<br /><strong>SHOP</strong></div>}</div>
      </section>
      {config.showProducts !== false && <section id="store-products" className="store-products"><div className="store-section-head"><div><small>THE BUSINESS CATALOGUE</small><h2>{config.description || "Explore the collection."}</h2></div><span>{products.length} products</span></div>
        {products.length ? <div className="store-product-grid">{products.map(product => <article className="store-product-card" key={product.id}>
          <button className="store-product-image" style={{ background: "#f0ece5" }} onClick={() => beginAdd(product.id)} disabled={product.stockQuantity <= 0}>
            {product.images[0] ? <img src={product.images[0]} alt={product.name} /> : <span className="store-image-placeholder"><Package size={30} /></span>}
            <span className="quick-add">{product.stockQuantity > 0 ? (product.options.length ? "Choose options" : "Add to bag") : "Out of stock"} <Plus size={14} /></span>
          </button>
          <div className="store-product-copy"><div><small>{product.category || "Collection"}</small><h3>{product.name}</h3></div><strong>{formatNaira(Number(product.price))}</strong></div>
          <span className="store-stock">{product.stockQuantity > 0 ? (product.stockQuantity < 6 ? "Few left" : "In stock") : "Out of stock"}</span>
        </article>)}</div> : <div className="empty-state">This business has not added any public products yet.</div>}
      </section>}
      {config.showAbout !== false && <section id="store-about" className="store-story"><div><small>SHOP WITH CONFIDENCE</small><h2>{config.aboutTitle}</h2><p>{config.aboutBody}</p></div><div className="story-image"><div className="store-contact-card"><Store size={26} /><strong>{business.name}</strong><span>{business.businessType || business.industryId.replaceAll("-", " ")}</span></div></div></section>}
      {config.showContact !== false && <section id="store-contact" className="store-contact-strip"><div><small>HAVE A QUESTION?</small><h2>Speak with {business.name}</h2><p>Contact the business directly about availability, orders and fulfilment.</p></div><Button variant="dark" onClick={() => { const target = config.showProducts !== false ? "store-products" : config.showAbout !== false ? "store-about" : null; if (target) document.getElementById(target)?.scrollIntoView({ behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" }); }}>{config.showProducts !== false ? "Browse catalogue" : config.showAbout !== false ? "Read our story" : "Back to top"} <ArrowUpRight size={16} /></Button></section>}
    </main>
    <footer className="store-footer"><strong>{business.name}</strong><span>{config.footerNote || "Orders are managed directly by this business."}</span><span>Powered by NaijaShop</span></footer>
    {variantProduct && <div className="checkout-overlay" onClick={() => setVariantProductId(null)}><div className="checkout-drawer" onClick={event => event.stopPropagation()}>
      <button className="drawer-close" onClick={() => setVariantProductId(null)}><X size={17} /></button><small className="eyebrow">PRODUCT OPTIONS</small><h2>{variantProduct.name}</h2>
      {variantProduct.options.map(group => <label key={group.name}>{group.name}<select value={selectedOptions[group.name] ?? ""} onChange={event => setSelectedOptions(current => ({ ...current, [group.name]: event.target.value }))}>{group.values.map(value => <option key={value} value={value}>{value}</option>)}</select></label>)}
      <Button variant="dark" className="full-btn" onClick={() => { addToCart(variantProduct.id, selectedOptions); setVariantProductId(null); }}>Add selected option to bag</Button>
    </div></div>}
    {checkoutOpen && <div className="checkout-overlay" onClick={() => setCheckoutOpen(false)}><div className="checkout-drawer" onClick={event => event.stopPropagation()}>
      <button className="drawer-close" onClick={() => setCheckoutOpen(false)}><X size={17} /></button>
      {orderResult ? <div className="order-success"><div className="success-mark"><Check size={24} /></div><small>ORDER REQUEST RECEIVED</small><h2>Thank you.</h2><p>{orderResult.message}</p><strong>{orderResult.orderNumber} · {formatNaira(Number(orderResult.total))}</strong><Button variant="coral" onClick={() => { setOrderResult(null); setCheckoutOpen(false); setCustomerName(""); setCustomerEmail(""); setCustomerPhone(""); setFulfillmentMethod("delivery"); setDeliveryAddress(""); setDeliveryCity(""); setDeliveryState(""); setDeliveryPostalCode(""); setDeliveryInstructions(""); setNotes(""); }}>Continue shopping</Button></div> : <>
        <small className="eyebrow">YOUR BAG</small><h2>{cartLines.length ? `${cartLines.reduce((sum, line) => sum + line.quantity, 0)} item(s)` : "Your bag is empty"}</h2>
        {cartLines.length ? <form onSubmit={submitOrder}>
          <div className="cart-lines">{cartLines.map((line, index) => <div className="cart-line" key={line.productId + ":" + JSON.stringify(line.options) + ":" + index}><div className="cart-thumb">{line.product.images[0] ? <img src={line.product.images[0]} alt="" /> : <Package size={18} />}</div><div><strong>{line.product.name}</strong><span>{line.quantity} × {formatNaira(Number(line.product.price))}{line.options && Object.keys(line.options).length ? " · " + Object.entries(line.options).map(([key, value]) => key + ": " + value).join(", ") : ""}</span></div><strong>{formatNaira(Number(line.product.price) * line.quantity)}</strong></div>)}</div>
          <div className="cart-total"><span>Items subtotal</span><strong>{formatNaira(total)}</strong></div>
          <label>Your name<input required minLength={2} maxLength={160} value={customerName} onChange={event => setCustomerName(event.target.value)} /></label>
          <label>Phone number<input required minLength={7} maxLength={32} value={customerPhone} onChange={event => setCustomerPhone(event.target.value)} placeholder="+234…" /></label>
          <label>Email (optional)<input type="email" maxLength={320} value={customerEmail} onChange={event => setCustomerEmail(event.target.value)} /></label>
          <div className="fulfillment-choice"><span>How would you like to receive this order?</span><div><button type="button" className={fulfillmentMethod === "delivery" ? "active" : ""} onClick={() => setFulfillmentMethod("delivery")}>Delivery</button><button type="button" className={fulfillmentMethod === "pickup" ? "active" : ""} onClick={() => setFulfillmentMethod("pickup")}>Pickup</button></div></div>
          {fulfillmentMethod === "delivery" && <div className="delivery-address-fields">
            <label>Street address<input required minLength={5} maxLength={500} value={deliveryAddress} onChange={event => setDeliveryAddress(event.target.value)} placeholder="House number, street and landmark" /></label>
            <div className="address-grid"><label>City / area<input required minLength={2} maxLength={120} value={deliveryCity} onChange={event => setDeliveryCity(event.target.value)} /></label><label>State<input required minLength={2} maxLength={120} value={deliveryState} onChange={event => setDeliveryState(event.target.value)} placeholder="Lagos" /></label></div>
            <label>Postal code (optional)<input maxLength={24} value={deliveryPostalCode} onChange={event => setDeliveryPostalCode(event.target.value)} /></label>
            <label>Delivery instructions (optional)<textarea maxLength={1000} value={deliveryInstructions} onChange={event => setDeliveryInstructions(event.target.value)} placeholder="Gate details, nearby landmark or preferred delivery time" /></label>
          </div>}
          <label>Order note (optional)<textarea maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Size, colour or other product details" /></label>
          {checkoutError && <p className="form-error" role="alert">{checkoutError}</p>}
          <Button type="submit" variant="dark" disabled={checkout.isPending || !cart.length} className="full-btn">{checkout.isPending ? "Sending order…" : "Send order request"} <ArrowUpRight size={16} /></Button>
          <small className="simulation-note"><CreditCard size={12} /> No payment is collected online in this checkout.</small>
        </form> : <div className="empty-bag"><ShoppingBag size={28} /><p>Pick a product from the collection to get started.</p><Button variant="secondary" onClick={() => setCheckoutOpen(false)}>Continue shopping</Button></div>}
      </>}
    </div></div>}
  </div>;
}
function IndustryPicker() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(getIndustry(readIndustry()));
  const [businessType, setBusinessType] = useState(() => localStorage.getItem("naijashop-business-type") || getIndustry(readIndustry()).subcategories[0]);
  const groups = ["Commerce", "Food & hospitality", "Services", "Property & mobility", "Creative & professional"] as const;
  const matches = industries.filter(industry =>
    industry.name.toLowerCase().includes(query.toLowerCase()) ||
    industry.subcategories.some(item => item.toLowerCase().includes(query.toLowerCase()))
  );
  const chooseIndustry = (industry: typeof industries[number]) => {
    setSelected(industry);
    saveIndustry(industry.id);
    const firstType = industry.subcategories[0] ?? industry.name;
    setBusinessType(firstType);
    localStorage.setItem("naijashop-business-type", firstType);
    setQuery("");
    setOpen(false);
  };

  return (
    <div className="industry-picker">
      <label>What kind of business are you building?
        <div className="industry-search">
          <Search size={14} />
          <input
            value={query}
            onFocus={() => setOpen(true)}
            onChange={event => { setQuery(event.target.value); setOpen(true); }}
            onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
            placeholder="Search or choose an industry"
            aria-expanded={open}
            aria-controls="industry-options"
          />
          <button type="button" onClick={() => setOpen(value => !value)} aria-label={open ? "Close industry list" : "Open industry list"}>
            <ChevronDown size={14} />
          </button>
        </div>
      </label>
      <div className="selected-industry">
        <span><strong>{selected.name}</strong><small>{selected.subcategories.slice(0, 3).join(" · ")}</small></span>
        <Pill tone="coral">{selected.group}</Pill>
      </div>
      {open && <div className="industry-results" id="industry-options" role="listbox" aria-label="Business industries">
        {groups.map(group => {
          const groupMatches = matches.filter(industry => industry.group === group);
          if (!groupMatches.length) return null;
          return <div className="industry-result-group" key={group}>
            <span className="industry-group-label">{group}</span>
            {groupMatches.map(industry => <button type="button" role="option" aria-selected={selected.id === industry.id} key={industry.id} onClick={() => chooseIndustry(industry)}>
              <span><strong>{industry.name}</strong><small>{industry.subcategories.join(" · ")}</small></span>
              {selected.id === industry.id ? <Check size={14} /> : <ChevronRight size={14} />}
            </button>)}
          </div>;
        })}
        {matches.length === 0 && <span className="industry-empty">No exact match. Try another term or choose Other business.</span>}
      </div>}
      <label>Specific business type
        <select value={businessType} onChange={event => { setBusinessType(event.target.value); localStorage.setItem("naijashop-business-type", event.target.value); }}>
          {selected.subcategories.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
    </div>
  );
}

function Onboarding() {
  const auth = trpc.auth.me.useQuery();
  const draftQuery = trpc.onboarding.getDraft.useQuery(undefined, { enabled: Boolean(auth.data) });
  const saveDraft = trpc.onboarding.saveDraft.useMutation();
  const clearDraft = trpc.onboarding.clearDraft.useMutation();
  const [, setLocation] = useLocation();
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [path, setPath] = useState<"self_service" | "assisted">("self_service");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [result, setResult] = useState<"self_service" | "assisted" | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!draftQuery.isFetched || draftHydrated) return;
    try {
      const localDraft = JSON.parse(localStorage.getItem("naijashop-onboarding-draft") || "null");
      const draft = localDraft ?? draftQuery.data;
      const savedMode = draft?.path ?? draft?.setupMode;
      if (savedMode === "self_service" || savedMode === "assisted") setPath(savedMode);
      if (typeof draft?.businessName === "string") setBusinessName(draft.businessName);
      if (typeof draft?.industryId === "string") saveIndustry(draft.industryId);
      if (typeof draft?.businessType === "string") localStorage.setItem("naijashop-business-type", draft.businessType);
      if (typeof draft?.email === "string") setEmail(draft.email);
      if (typeof draft?.contactEmail === "string") setEmail(draft.contactEmail);
      if (typeof draft?.phone === "string") setPhone(draft.phone);
      if (typeof draft?.address === "string") setAddress(draft.address);
      if (typeof draft?.city === "string") setCity(draft.city);
      if (typeof draft?.state === "string") setState(draft.state);
    } catch { localStorage.removeItem("naijashop-onboarding-draft"); }
    setDraftHydrated(true);
  }, [draftQuery.isFetched, draftHydrated]);
  useEffect(() => {
    if (!draftHydrated || !auth.data || result) return;
    const draft = { businessName, industryId: readIndustry(), businessType: localStorage.getItem("naijashop-business-type") || getIndustry(readIndustry()).subcategories[0], contactEmail: email, phone, address, city, state, setupMode: path };
    localStorage.setItem("naijashop-onboarding-draft", JSON.stringify({ ...draft, path }));
    const timer = window.setTimeout(() => saveDraft.mutate(draft), 700);
    return () => window.clearTimeout(timer);
  }, [draftHydrated, auth.data?.id, path, businessName, email, phone, address, city, state, result]);
  const onboarding = trpc.onboarding.submit.useMutation({
    onSuccess: data => { localStorage.removeItem("naijashop-onboarding-draft"); clearDraft.mutate(); if (data.mode === "self_service") localStorage.setItem("naijashop-active-business-id", String(data.business.id)); setResult(data.mode); },
    onError: mutationError => setError(mutationError.message),
  });

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const industryId = readIndustry();
    const businessType = localStorage.getItem("naijashop-business-type") || getIndustry(industryId).subcategories[0];
    onboarding.mutate({
      businessName: businessName.trim(),
      industryId,
      businessType,
      contactEmail: email.trim() || undefined,
      phone: phone.trim() || undefined, address: address.trim() || undefined,
      city: city.trim() || undefined, state: state.trim() || undefined,
      setupMode: path,
    });
  };

  if (auth.isLoading) return <div className="auth-loading">Loading your account…</div>;
  if (!auth.data) return <AuthPage initialMode="register" />;
  if (!draftHydrated) return <div className="auth-loading">Restoring your saved setup…</div>;

  return <div className="onboarding-page">
    <header className="onboarding-nav"><Brand /><span><LockKeyhole size={13} /> Secure setup · takes 4 minutes</span></header>
    <main className="onboarding-main">
      {result ? <div className="onboarding-success">
        <div className="success-mark"><Check size={26} /></div>
        <span className="eyebrow">{result === "assisted" ? "REQUEST RECORDED" : "BUSINESS CREATED"}</span>
        <h1>{result === "assisted" ? <>We’ll help you<br /><em>get set up.</em></> : <>Your business<br /><em>has a home.</em></>}</h1>
        <p>{result === "assisted"
          ? "Your assisted setup request has been saved. Our team can now review the business details you submitted."
          : "Your business profile has been saved to your account. Storefront publishing and day-to-day workspace setup are the next steps."}</p>
        <Button variant="coral" onClick={() => setLocation(result === "self_service" ? "/merchant" : "/")}>{result === "self_service" ? "Open my workspace" : "Back to NaijaShop"} <ArrowUpRight size={16} /></Button>
      </div> : <>
        <div className="onboarding-intro"><span className="eyebrow">LET’S GET YOU MOVING</span><h1>Choose your<br /><em>starting line.</em></h1><p>Start hands-on in minutes, or let our team build the first version with you.</p></div>
        <div className="path-grid">
          <button type="button" className={`path-card ${path === "self_service" ? "selected" : ""}`} onClick={() => setPath("self_service")}>
            <div className="path-card-icon"><WandSparkles size={21} /></div><div className="path-card-top"><span>01 / SELF-SERVICE</span>{path === "self_service" && <Check size={17} />}</div>
            <h3>Build it yourself</h3><p>Choose a template, add your products and publish a store you’re proud of.</p><span className="path-time"><Clock3 size={14} /> Go live today</span>
          </button>
          <button type="button" className={`path-card ${path === "assisted" ? "selected" : ""}`} onClick={() => setPath("assisted")}>
            <div className="path-card-icon assisted"><Headphones size={21} /></div><div className="path-card-top"><span>02 / ASSISTED SETUP</span>{path === "assisted" && <Check size={17} />}</div>
            <h3>Build it with us</h3><p>Our team configures your store, uploads your catalogue and gets your payments ready.</p><span className="path-time"><WalletCards size={14} /> From ₦75,000</span>
          </button>
        </div>
        <form className="onboarding-form" onSubmit={submit}>
          <div className="form-line">
            <label>What should we call your business?<input value={businessName} onChange={event => setBusinessName(event.target.value)} placeholder="e.g. SoleMate" required minLength={2} maxLength={160} /></label>
            <IndustryPicker />
          </div>
          <label>Your business email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@yourbusiness.ng" /></label>
          <label>Business phone number<input type="tel" maxLength={32} value={phone} onChange={event => setPhone(event.target.value)} placeholder="+234…" /></label>
          <label>Business street address<input maxLength={255} value={address} onChange={event => setAddress(event.target.value)} placeholder="Street and number" /></label>
          <div className="form-line"><label>City<input maxLength={120} value={city} onChange={event => setCity(event.target.value)} placeholder="e.g. Ikeja" /></label><label>State<input maxLength={120} value={state} onChange={event => setState(event.target.value)} placeholder="e.g. Lagos" /></label></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="back-link" onClick={() => setLocation("/")}><ArrowDownRight size={14} /> Back to home</button>
            <Button type="submit" variant="coral" disabled={onboarding.isPending}>{onboarding.isPending ? "Saving..." : path === "assisted" ? "Request assisted setup" : "Create my workspace"} <ArrowUpRight size={16} /></Button>
          </div>
        </form>
      </>}
    </main>
  </div>;
}

function AdminDashboard() {
  const auth = trpc.auth.me.useQuery();
  const [active, setActive] = useState("Overview");
  const adminNav = [["Overview", LayoutDashboard], ["Businesses", Store], ["Accounts", Users], ["Setup requests", FileText], ["Plans", CreditCard], ["Usage", BarChart3], ["Support", LifeBuoy], ["Audit logs", ReceiptText]] as const;
  if (auth.isLoading) return <div className="auth-loading" role="status">Loading platform account…</div>;
  if (auth.error) return <div className="auth-loading" role="alert">Could not verify platform access: {auth.error.message}</div>;
  if (!auth.data) return <AuthPage initialMode="login" />;
  if (auth.data.role !== "admin") return <div className="auth-loading"><div><h2>Admin access required</h2><p>This account does not have platform administrator permissions.</p><button className="auth-submit" onClick={() => window.location.assign("/")}>Return to NaijaShop</button></div></div>;
  return <div className="admin-shell">
    <aside className="admin-rail"><Brand inverse /><div className="admin-label">PLATFORM CONTROL</div>
      {adminNav.map(([label, Icon]) => <button key={label} onClick={() => setActive(label)} className={active === label ? "active" : ""}><Icon size={16} />{label}</button>)}
      <div className="admin-rail-bottom"><Pill tone="green"><span className="status-dot" /> Connected to platform data</Pill><Link href="/">Exit admin <ArrowUpRight size={13} /></Link></div>
    </aside>
    <main className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">NAIJASHOP / SUPER-ADMIN</span><h1>{active}</h1></div><div className="topbar-actions"><div className="admin-avatar">SA</div></div></header>
      <div className="admin-content">
        {active === "Plans" ? <AdminPlans /> : active === "Businesses" ? <AdminBusinesses /> : active === "Accounts" ? <AdminAccounts /> : active === "Setup requests" ? <AdminSetupRequests /> : active === "Overview" ? <AdminOverview /> : active === "Usage" ? <AdminUsage /> : active === "Audit logs" ? <AdminAuditLogs /> : active === "Support" ? <AdminSupport /> : <div className="panel empty-state">{active} controls will appear when their underlying platform records are implemented.</div>}
      </div>
    </main>
  </div>;
}

function AdminOverview() {
  const query = trpc.platformAdmin.stats.useQuery();
  const stats = query.data;
  return <div>
    <div className="admin-welcome"><div><span className="eyebrow">PLATFORM PULSE</span><h2>Platform operations.</h2><p>These totals are read from the platform database, not demo counters.</p></div></div>
    {query.isLoading ? <div className="panel empty-state">Loading platform metrics…</div> : query.error ? <div className="panel empty-state">Could not load platform metrics: {query.error.message}</div> : <div className="admin-metrics">
      <MetricCard label="Registered businesses" value={String(stats?.businesses ?? 0)} note="All business accounts" tone="coral" />
      <MetricCard label="Active businesses" value={String(stats?.activeBusinesses ?? 0)} note="Not suspended or archived" tone="green" />
      <MetricCard label="Products" value={String(stats?.products ?? 0)} note="Across all businesses" />
      <MetricCard label="Orders" value={String(stats?.orders ?? 0)} note="Recorded platform orders" />
      <MetricCard label="Setup requests" value={String(stats?.onboardingRequests ?? 0)} note="Awaiting admin review" />
      <MetricCard label="AI requests · 30 days" value={String(stats?.aiRequestsLast30Days ?? 0)} note="Recorded assistant calls" />
      <MetricCard label="AI tokens · 30 days" value={Number(stats?.aiTokensLast30Days ?? 0).toLocaleString("en-NG")} note="Input and output tokens" />
      <MetricCard label="Subscription MRR estimate" value={formatNaira(Number(stats?.subscriptionMrrEstimate ?? 0))} note="Active plan prices; not confirmed cash collected" />
      <MetricCard label="Merchant sales · 30 days" value={formatNaira(Number(stats?.merchantSalesLast30Days ?? 0))} note="Paid customer transactions; not NaijaShop revenue" />
      <MetricCard label="Estimated AI spend · 30 days" value={formatNaira(Number(stats?.aiEstimatedCostLast30Days ?? 0))} note="Only where provider cost data was recorded" />
    </div>}
    <div className="panel admin-data-note"><ShieldCheck size={16} /><span>Subscription MRR is the monthly list-price value of active subscriptions, not confirmed cash collected. Merchant sales are payment volume processed for businesses. AI spend is estimated only from recorded provider cost values; missing provider pricing is not guessed.</span></div>
  </div>;
}

function AdminUsage() {
  const query = trpc.platformAdmin.aiUsage.useQuery();
  const totalTokens = query.data?.reduce((sum, item) => sum + item.totalTokens, 0) ?? 0;
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">AI CONSUMPTION</small><h3>Recent tenant usage</h3></div><Pill>{query.data?.length ?? 0} records</Pill></div>
    <div className="admin-usage-summary"><strong>{totalTokens.toLocaleString("en-NG")}</strong><span>tokens across the latest 100 recorded requests</span></div>
    {query.isLoading ? <div className="empty-state">Loading AI usage…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map((item, index) => <div className="admin-record-row" key={item.businessId + "-" + item.createdAt.toString() + "-" + index}>
      <div className="tenant-avatar">{item.businessName.slice(0,2).toUpperCase()}</div>
      <div><strong>{item.businessName}</strong><span>{item.feature} · {item.model}</span></div>
      <small>{item.inputTokens.toLocaleString("en-NG")} in / {item.outputTokens.toLocaleString("en-NG")} out</small>
      <Pill>{item.totalTokens.toLocaleString("en-NG")} tokens</Pill>
      <small>{new Date(item.createdAt).toLocaleString("en-NG")}</small>
    </div>) : <div className="empty-state">No AI usage has been recorded yet.</div>}
    <p className="admin-data-note">Token usage is recorded per business. Monetary cost is not estimated until each provider/model has a verified price configuration.</p>
  </div>;
}

function AdminBusinesses() {
  const query = trpc.platformAdmin.businesses.useQuery();
  const utils = trpc.useUtils();
  const updateStatus = trpc.platformAdmin.updateBusinessStatus.useMutation({
    onSuccess: async () => { await Promise.all([utils.platformAdmin.businesses.invalidate(), utils.platformAdmin.stats.invalidate(), utils.platformAdmin.auditLogs.invalidate()]); },
  });
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">TENANT DIRECTORY</small><h3>Registered businesses</h3></div><Pill>{query.data?.length ?? 0} records</Pill></div>
    {query.isLoading ? <div className="empty-state">Loading businesses…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(business => <div className="admin-record-row" key={business.id}>
      <div className="tenant-avatar">{business.name.slice(0,2).toUpperCase()}</div>
      <div><strong>{business.name}</strong><span>{business.industryId.replaceAll("-", " ")} · {business.businessType ?? "Business type not set"}</span></div>
      <Pill tone={business.status === "active" ? "green" : "coral"}>{business.status}</Pill>
      <small>{new Date(business.createdAt).toLocaleDateString("en-NG")}</small>
      <select aria-label={"Change status for " + business.name} value={business.status} disabled={updateStatus.isPending} onChange={event => {
        const status = event.target.value as "active" | "suspended" | "archived";
        const reason = window.prompt("Reason for this platform status change (required):");
        if (reason && reason.trim().length >= 3) updateStatus.mutate({ businessId: business.id, status, reason: reason.trim() });
      }}>
        <option value="active">Active</option><option value="suspended">Suspend</option><option value="archived">Archive</option>
      </select>
    </div>) : <div className="empty-state">No businesses have been registered yet.</div>}
    {updateStatus.error && <p className="form-error" role="alert">{updateStatus.error.message}</p>}
  </div>;
}
 
function AdminAccounts() {
  const query = trpc.platformAdmin.accounts.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.platformAdmin.updateAccountStatus.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.platformAdmin.accounts.invalidate(), utils.platformAdmin.auditLogs.invalidate()]);
    },
  });
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">ACCOUNT SECURITY</small><h3>Platform accounts</h3></div><Pill>{query.data?.length ?? 0} accounts</Pill></div>
    {query.isLoading ? <div className="empty-state">Loading accounts…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(account => <div className="admin-record-row" key={account.id}>
      <div className="tenant-avatar">{(account.name || account.email || "U").slice(0,2).toUpperCase()}</div>
      <div><strong>{account.name || "Unnamed account"}</strong><span>{account.email || "No email"} · {account.role} · Joined {new Date(account.createdAt).toLocaleDateString("en-NG")}</span>{account.suspensionReason && <small>Reason: {account.suspensionReason}</small>}</div>
      <Pill tone={account.accountStatus === "active" ? "green" : "coral"}>{account.accountStatus}</Pill>
      <Button variant={account.accountStatus === "active" ? "ghost" : "secondary"} disabled={update.isPending} onClick={() => {
        const next = account.accountStatus === "active" ? "suspended" : "active";
        const reason = window.prompt(next === "suspended" ? "Reason for suspending this account (required):" : "Reason for reinstating this account (required):");
        if (reason && reason.trim().length >= 3) update.mutate({ userId: account.id, status: next, reason: reason.trim() });
      }}>{account.accountStatus === "active" ? "Suspend" : "Reinstate"}</Button>
    </div>) : <div className="empty-state">No accounts have been registered yet.</div>}
    {update.error && <p className="form-error" role="alert">{update.error.message}</p>}
    <p className="admin-data-note">Suspending an account revokes its existing sessions and blocks authenticated API access. Reinstating it restores sign-in eligibility; the user must sign in again.</p>
  </div>;
}

function AdminSupport() {
  const query = trpc.platformAdmin.supportTickets.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.platformAdmin.updateSupportTicket.useMutation({
    onSuccess: async () => { await Promise.all([utils.platformAdmin.supportTickets.invalidate(), utils.platformAdmin.auditLogs.invalidate()]); },
  });
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">MERCHANT CARE</small><h3>Platform support inbox</h3></div><Pill>{query.data?.filter(ticket => ticket.status === "open" || ticket.status === "in_progress").length ?? 0} active</Pill></div>
    {query.isLoading ? <div className="empty-state">Loading support tickets…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(ticket => <article className="admin-record-row request-row" key={ticket.id}>
      <div className="tenant-avatar"><LifeBuoy size={16} /></div>
      <div><strong>{ticket.subject}</strong><span>{ticket.businessName} · {ticket.priority} priority · {new Date(ticket.createdAt).toLocaleString("en-NG")}</span><p>{ticket.message}</p>{ticket.adminReply && <p><b>Latest reply:</b> {ticket.adminReply}</p>}</div>
      <select aria-label={"Update ticket " + ticket.id} value={ticket.status} disabled={update.isPending} onChange={event => update.mutate({ ticketId: ticket.id, status: event.target.value as "open" | "in_progress" | "resolved" | "closed" })}>
        <option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option>
      </select>
      <Button variant="secondary" disabled={update.isPending} onClick={() => {
        const reply = window.prompt("Reply to " + ticket.businessName + ":");
        if (reply !== null) update.mutate({ ticketId: ticket.id, status: ticket.status as "open" | "in_progress" | "resolved" | "closed", adminReply: reply.trim() });
      }}>Reply</Button>
    </article>) : <div className="empty-state">No support tickets have been submitted yet.</div>}
    {update.error && <p className="form-error" role="alert">{update.error.message}</p>}
  </div>;
}

function AdminAuditLogs() {
  const query = trpc.platformAdmin.auditLogs.useQuery({ limit: 150 });
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">PLATFORM ACTIVITY</small><h3>Administrative and business audit trail</h3></div><Pill>{query.data?.length ?? 0} events</Pill></div>
    {query.isLoading ? <div className="empty-state">Loading audit events…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(item => <div className="admin-record-row" key={item.id}>
      <div className="tenant-avatar"><ReceiptText size={16} /></div>
      <div><strong>{item.action.replaceAll(".", " ")}</strong><span>{item.businessName ?? "Platform-wide"} · {item.actorName ?? item.actorEmail ?? "System"} · {item.entityType}{item.entityId ? " #" + item.entityId : ""}</span>{item.action === "account.recovery_requested" && typeof item.metadata?.message === "string" && <p>{item.metadata.message}</p>}</div>
      <small>{new Date(item.createdAt).toLocaleString("en-NG")}</small>
    </div>) : <div className="empty-state">No audit events have been recorded yet.</div>}
  </div>;
}

function AdminSetupRequests() {
  const query = trpc.platformAdmin.onboardingRequests.useQuery();
  const utils = trpc.useUtils();
  const update = trpc.platformAdmin.updateOnboardingStatus.useMutation({
    onSuccess: () => utils.platformAdmin.onboardingRequests.invalidate(),
  });
  return <div className="panel admin-record-panel">
    <div className="panel-heading"><div><small className="eyebrow">ASSISTED ONBOARDING</small><h3>Setup requests</h3></div><Pill>{query.data?.length ?? 0} requests</Pill></div>
    {query.isLoading ? <div className="empty-state">Loading setup requests…</div> : query.error ? <div className="empty-state">{query.error.message}</div> : query.data?.length ? query.data.map(request => <div className="admin-record-row request-row" key={request.id}>
      <div className="tenant-avatar">{request.businessName.slice(0,2).toUpperCase()}</div>
      <div><strong>{request.businessName}</strong><span>{request.industryId.replaceAll("-", " ")} · {request.businessType ?? "Type not set"} · {request.contactEmail ?? "No contact email"}</span></div>
      <small>{new Date(request.createdAt).toLocaleDateString("en-NG")}</small>
      <select aria-label={"Update status for " + request.businessName} value={request.status} disabled={update.isPending} onChange={event => update.mutate({ requestId: request.id, status: event.target.value as "new" | "reviewing" | "approved" | "rejected" })}>
        <option value="new">New</option><option value="reviewing">Reviewing</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select>
    </div>) : <div className="empty-state">No assisted setup requests yet.</div>}
    {update.error && <p className="form-error">{update.error.message}</p>}
  </div>;
}

function AdminPlans() {
  const query = trpc.platformAdmin.plans.useQuery();
  const requests = trpc.platformAdmin.subscriptionRequests.useQuery();
  const subscriptionsQuery = trpc.platformAdmin.subscriptions.useQuery();
  const utils = trpc.useUtils();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");
  const [productLimit, setProductLimit] = useState("15");
  const [staffLimit, setStaffLimit] = useState("1");
  const [aiLimit, setAiLimit] = useState("20000");
  const [whatsapp, setWhatsapp] = useState(false);
  const [customDomain, setCustomDomain] = useState(false);
  const [active, setActive] = useState(true);
  const [features, setFeatures] = useState("");
  const [error, setError] = useState("");
  const selected = query.data?.find(plan => plan.id === selectedId) ?? query.data?.[0];
  useEffect(() => {
    if (!selected) return;
    setSelectedId(selected.id); setName(selected.name); setDescription(selected.description); setPrice(String(Number(selected.monthlyPrice)));
    setProductLimit(String(selected.productLimit)); setStaffLimit(String(selected.staffLimit));
    setAiLimit(String(selected.aiMonthlyTokenLimit)); setWhatsapp(selected.whatsappEnabled);
    setCustomDomain(selected.customDomain); setActive(selected.active); setFeatures(selected.features.join("\n"));
  }, [selected?.id]);
  const save = trpc.platformAdmin.updatePlan.useMutation({
    onSuccess: async () => { setError(""); await utils.platformAdmin.plans.invalidate(); },
    onError: mutationError => setError(mutationError.message),
  });
  const review = trpc.platformAdmin.reviewSubscriptionRequest.useMutation({
    onSuccess: async () => {
      setError("");
      await Promise.all([utils.platformAdmin.subscriptionRequests.invalidate(), utils.platformAdmin.subscriptions.invalidate()]);
    },
    onError: mutationError => setError(mutationError.message),
  });
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    save.mutate({
      planId: selected.id, name: name.trim(), description: description.trim(), monthlyPrice: Number(price),
      productLimit: Number(productLimit), staffLimit: Number(staffLimit),
      aiMonthlyTokenLimit: Number(aiLimit), whatsappEnabled: whatsapp,
      customDomain, active, features: features.split("\n").map(item => item.trim()).filter(Boolean),
    });
  };
  return <div className="admin-plans">
    {(query.error || requests.error || subscriptionsQuery.error) && <p className="form-error" role="alert">Could not load plan administration data: {(query.error || requests.error || subscriptionsQuery.error)?.message} <Button variant="ghost" onClick={() => void Promise.all([query.refetch(), requests.refetch(), subscriptionsQuery.refetch()])}>Retry</Button></p>}
    {query.isLoading || requests.isLoading || subscriptionsQuery.isLoading ? <p className="form-hint" role="status">Loading plan administration data…</p> : null}
    
    <div className="admin-welcome"><div><span className="eyebrow">ENTITLEMENT CONTROL</span><h2>Plans that flex with the business.</h2><p>Prices, product limits and feature access are stored centrally and enforced by the server.</p></div></div>
    <div className="admin-plan-layout">
      <div className="admin-plan-list">{!query.isLoading && !query.error && !query.data?.length ? <div className="empty-state">No subscription plans have been configured.</div> : query.data?.map(plan => <button key={plan.id} className={selected?.id === plan.id ? "selected" : ""} onClick={() => setSelectedId(plan.id)}><span>{plan.code}</span><strong>{formatNaira(Number(plan.monthlyPrice))}<small>/ mo</small></strong><span>{plan.productLimit.toLocaleString("en-NG")} products</span><ChevronRight size={15} /></button>)}</div>
      <form className="panel plan-editor" onSubmit={submit}>
        <div className="panel-heading"><div><small className="eyebrow">EDITING PLAN</small><h3>{selected?.code ?? "Loading plans"}</h3></div><Pill tone={active ? "green" : "coral"}>{active ? "Published" : "Hidden"}</Pill></div>
        {selected ? <>
          <label>Display name<input required maxLength={80} value={name} onChange={event => setName(event.target.value)} /></label>
          <label>Description<textarea maxLength={500} value={description} onChange={event => setDescription(event.target.value)} /></label>
          <label>Monthly price (₦)<input type="number" min="0" step="0.01" required value={price} onChange={event => setPrice(event.target.value)} /></label>
          <label>Active product limit<input type="number" min="1" step="1" required value={productLimit} onChange={event => setProductLimit(event.target.value)} /></label>
          <label>Staff seats<input type="number" min="1" step="1" required value={staffLimit} onChange={event => setStaffLimit(event.target.value)} /></label>
          <label>AI token allowance · rolling 30 days<input type="number" min="0" step="1" required value={aiLimit} onChange={event => setAiLimit(event.target.value)} /></label>
          <label>Included features<textarea rows={5} value={features} onChange={event => setFeatures(event.target.value)} placeholder="One feature per line" /></label>
          <div className="feature-toggle-list"><span>FEATURE ACCESS</span>
            <label><span>WhatsApp integration</span><input type="checkbox" checked={whatsapp} onChange={event => setWhatsapp(event.target.checked)} /></label>
            <label><span>Custom domains</span><input type="checkbox" checked={customDomain} onChange={event => setCustomDomain(event.target.checked)} /></label>
            <label><span>Plan visible to merchants</span><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" variant="coral" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save plan changes"}</Button>
        </> : <div className="empty-state">Loading subscription plans…</div>}
      </form>
    </div>
    <div className="panel admin-record-panel">
      <div className="panel-heading"><div><small className="eyebrow">MERCHANT REQUESTS</small><h3>Plan change approvals</h3></div><Pill>{requests.data?.filter(item => item.status === "new").length ?? 0} pending</Pill></div>
      {requests.isLoading ? <div className="empty-state">Loading plan requests…</div> : requests.error ? <div className="empty-state" role="alert">{requests.error.message}</div> : requests.data?.length ? requests.data.map(item => <div className="admin-record-row request-row" key={item.id}>
        <div className="tenant-avatar">{item.businessName.slice(0,2).toUpperCase()}</div>
        <div><strong>{item.businessName}</strong><span>Requested {item.requestedPlanName} · {item.note || "No note"}</span></div>
        <Pill>{item.status}</Pill>
        {item.status === "new" ? <div className="form-actions"><Button variant="coral" disabled={review.isPending} onClick={() => review.mutate({ requestId: item.id, status: "approved" })}>Approve</Button><Button variant="ghost" disabled={review.isPending} onClick={() => review.mutate({ requestId: item.id, status: "rejected" })}>Reject</Button></div> : <small>{new Date(item.createdAt).toLocaleDateString("en-NG")}</small>}
      </div>) : <div className="empty-state">No plan change requests have been submitted.</div>}
    </div>
    <div className="panel admin-record-panel">
      <div className="panel-heading"><div><small className="eyebrow">ACTIVE ENTITLEMENTS</small><h3>Business subscriptions</h3></div><Pill>{subscriptionsQuery.data?.length ?? 0} records</Pill></div>
      {subscriptionsQuery.isLoading ? <div className="empty-state">Loading subscriptions…</div> : subscriptionsQuery.data?.map(item => <div className="admin-record-row" key={item.businessId}>
        <div className="tenant-avatar">{item.businessName.slice(0,2).toUpperCase()}</div><div><strong>{item.businessName}</strong><span>{item.planName} · {item.planCode}</span></div><Pill tone={item.status === "active" ? "green" : "coral"}>{item.status}</Pill><small>Updated {new Date(item.updatedAt).toLocaleDateString("en-NG")}</small>
      </div>)}
    </div>
  </div>;
}
export default function Home() {
  const [path] = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [path]);
  if (path.startsWith("/forgot-password") || path.startsWith("/reset-password") || path.startsWith("/account-recovery")) return <AccountRecovery />;
  if (path.startsWith("/login")) return <AuthPage initialMode="login" />;
  if (path.startsWith("/register")) return <AuthPage initialMode="register" />;
  if (path.startsWith("/merchant")) return <MerchantWorkspace />;
  if (path.startsWith("/store/")) return <Storefront />;
  if (path.startsWith("/onboarding")) return <Onboarding />;
  if (path.startsWith("/admin")) return <AdminDashboard />;
  if (path.startsWith("/pricing")) return <div className="standalone-public"><PublicNav /><PricingSection /><HomeFooter /></div>;
  if (path.startsWith("/templates")) return <TemplateLibrary />;
  return <PublicSite />;
}
