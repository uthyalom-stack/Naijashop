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
  WalletCards,
  WandSparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { setActiveBusinessId, useActiveBusiness } from "@/lib/activeBusiness";
import { TemplateMarketplace, TemplateAdmin, IndustryAdmin, TemplateSiteRenderer, type MarketplaceTemplate } from "@/components/TemplateMarketplace";
import {
  addDemoOrder,
  askAssistant,
  demoProducts,
  formatNaira,
  getIndustry,
  industries,
  industryTemplates,
  initialOrders,
  plans,
  readBuilderDraft,
  readBusinessProfile,
  readFavourites,
  readIndustry,
  readOrders,
  readProducts,
  readWhatsAppMessages,
  saveBuilderDraft,
  saveBusinessProfile,
  saveFavourites,
  saveIndustry,
  readPlan,
  saveOrders,
  savePlan,
  saveProducts,
  saveWhatsAppMessages,
  type BuilderDraft,
  type DemoBusinessProfile,
  type DemoWhatsAppMessage,
  type DemoOrder,
  type PlanId,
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
    <button type={type} onClick={onClick} disabled={disabled} className={`btn btn-${variant} ${className}`}>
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
        <button className="nav-login" onClick={() => setLocation("/merchant")}>Log in</button>
        <Button onClick={() => setLocation("/onboarding")} className="nav-cta">Start for free <ArrowUpRight size={15} /></Button>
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
          <Button onClick={() => setLocation("/onboarding")}>Build your store <ArrowUpRight size={17} /></Button>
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
              <div className="mock-lower"><div className="mock-chart"><div className="mini-title"><span>Sales performance</span><small>Last 30 days⌄</small></div><div className="bars">{[42, 55, 49, 66, 53, 70, 61, 82, 73, 92, 76, 88].map((h, i) => <i key={i} style={{ height: `${h}%` }} className={i === 9 ? "hot" : ""} />)}</div><div className="chart-labels"><span>01 Dec</span><span>08 Dec</span><span>15 Dec</span><span>Today</span></div></div><div className="mock-ai"><div className="ai-orb"><WandSparkles size={16} /></div><small>Naija AI</small><p>“Your Atlas Runner is moving 2× faster this week. Time to restock?”</p><button>View suggestion <ChevronRight size={13} /></button></div></div>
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

function LiveTemplatePreview({ template, onClose, onSelect }: { template: (typeof industryTemplates)[number]; onClose: () => void; onSelect: () => void }) {
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [gallery, setGallery] = useState(0);
  const industry = getIndustry(template.industryId);
  const isCommerce = industry.group === "Commerce" || template.supportedFeatures.includes("Products");
  const isService = !isCommerce;
  const heroCopy = template.style === "Editorial" ? ["A sharper point of", "view."] : template.style === "Bold" ? ["Make your next", "move louder."] : template.style === "Minimal" ? ["Less noise.", "More clarity."] : ["Built for the way", "you work."];
  const sampleImage = template.previewImage;
  const notify = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2200); };
  const deviceLabel = device === "mobile" ? "390 × 844 mobile" : device === "tablet" ? "Tablet preview" : "Desktop preview";
  return <div className="live-preview-overlay" onClick={onClose}><div className="live-preview-dialog" onClick={event => event.stopPropagation()}><header className="live-preview-header"><button className="preview-back" onClick={onClose}>← Back to marketplace</button><div><strong>{template.name}</strong><span>{template.industryName} · v{template.version}</span></div><button className="drawer-close" onClick={onClose} aria-label="Close preview"><X size={17} /></button></header><div className="live-preview-body"><aside className="live-preview-info"><span className="eyebrow">LIVE TEMPLATE PREVIEW</span><h2>{template.name}</h2><p>{template.description}</p><div className="preview-meta-list"><div><span>Design direction</span><strong>{template.style}</strong></div><div><span>Layout</span><strong>{template.layoutType}</strong></div><div><span>Access</span><strong>{template.access} · {template.access === "Free" ? "all plans" : "Growth and above"}</strong></div></div><small className="preview-feature-label">SUPPORTED CAPABILITIES</small><div className="preview-feature-pills">{template.supportedFeatures.slice(0, 8).map(feature => <Pill key={feature} tone="neutral">{feature}</Pill>)}</div><p className="preview-honesty"><Check size={13} /> This is the same implementation pattern carried into the builder. Interactions are controlled demo actions.</p><Button variant="coral" onClick={onSelect}>{template.access === "Premium" ? "Select template" : "Use this template"} <ArrowUpRight size={15} /></Button></aside><section className={`live-preview-stage device-${device}`}><div className="live-preview-toolbar"><button className="preview-control" onClick={onClose}>←</button><div className="device-toggle"><button className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")} aria-label="Desktop preview"><MonitorIcon /></button><button className={device === "tablet" ? "active" : ""} onClick={() => setDevice("tablet")} aria-label="Tablet preview"><span className="tablet-icon" /></button><button className={device === "mobile" ? "active" : ""} onClick={() => setDevice("mobile")} aria-label="Mobile preview"><PhoneIcon /></button></div><span className="preview-device-label">{deviceLabel}</span><button className="preview-control" onClick={onClose}>×</button></div><div className="live-site-frame"><div className={`live-site style-${template.style.toLowerCase()}`}><div className="live-site-nav"><button className="live-brand" onClick={() => notify("Demo home link")}>{industry.name.split(" ")[0]}<span>studio</span></button><nav className={menuOpen ? "open" : ""}><button onClick={() => notify(isCommerce ? "Demo catalogue opened" : "Demo services opened")}>{isCommerce ? "Catalogue" : "Services"}</button><button onClick={() => notify("Demo story opened")}>Our story</button><button onClick={() => notify("Demo contact opened")}>Contact</button></nav><div className="live-nav-actions"><button onClick={() => setMenuOpen(value => !value)} className="live-menu-button"><Menu size={15} /></button><button onClick={() => notify(`${cartCount} demo item${cartCount === 1 ? "" : "s"} in bag`)}><ShoppingBag size={14} /><span>{cartCount}</span></button></div></div><div className="live-hero" style={{ background: template.accent }}><div className="live-hero-copy"><small>{industry.name.toUpperCase()} / 2026</small><h3>{heroCopy[0]}<br /><em>{heroCopy[1]}</em></h3><p>{isCommerce ? `A considered digital home for ${industry.name.toLowerCase()} businesses.` : `A clear, welcoming way to help customers discover ${industry.name.toLowerCase()} services.`}</p><button className="live-cta" onClick={() => notify(isCommerce ? "Demo catalogue ready" : "Demo enquiry form ready")}>{isCommerce ? "Explore collection" : "Start an enquiry"} <ArrowUpRight size={13} /></button></div><div className="live-hero-image"><img src={sampleImage} alt="Template sample" /></div></div>{isCommerce ? <div className="live-content"><div className="live-content-head"><span>CURATED FOR THE EVERYDAY</span><button onClick={() => notify("Showing all demo records")}>View all <ArrowUpRight size={12} /></button></div><div className="live-card-grid">{demoProducts.slice(0, 3).map((product, index) => <button className="live-product-card" key={product.id} onClick={() => { setCartCount(count => count + 1); notify(`${product.name} added to demo bag`); }}><div className="live-product-image" style={{ background: ["#e8efe9", "#eee3d8", "#e5e9ef"][index] }}><img src={product.image} alt={product.name} /></div><small>{product.category}</small><strong>{product.name}</strong><span>{formatNaira(product.price)}</span></button>)}</div></div> : <div className="live-content service-content"><div className="live-content-head"><span>WHAT WE CAN HELP WITH</span><button onClick={() => notify("Demo booking flow ready")}>Book a time <ArrowUpRight size={12} /></button></div><div className="live-service-grid">{industry.modules.slice(0, 3).map(module => <button key={module} onClick={() => notify(`${module} demo flow opened`)}><span><Sparkles size={13} /></span><strong>{module}</strong><small>Explore this workflow <ArrowUpRight size={11} /></small></button>)}</div></div>}<div className="live-gallery"><button onClick={() => setGallery(value => (value + 2) % 3)}>←</button><span>{gallery + 1} / 3 · {template.layout}</span><button onClick={() => setGallery(value => (value + 1) % 3)}>→</button></div><footer className="live-site-footer"><strong>{industry.name.split(" ")[0]}<span>studio</span></strong><small>Built for Nigerian businesses · Demo site</small><button onClick={() => notify("Demo WhatsApp CTA")}>WhatsApp us</button></footer></div></div>{notice && <div className="live-preview-toast"><Check size={13} /> {notice}</div>}</section></div></div></div>;
}

function TemplateLibrary() { return <TemplateMarketplace />; }

function TemplatesSection() {
  const [, setLocation] = useLocation();
  const templates = [{ name: "SoleMate", type: "Footwear", image: "/assets/solemate-sneaker.webp", color: "#292823" }, { name: "Loom & Line", type: "Clothing", image: "/assets/loom-editorial.jpg", color: "#dfe9e2" }, { name: "Nuru Skin", type: "Beauty", image: "/assets/nuru-skincare.jpeg", color: "#e8ddd2" }];
  return <section id="templates" className="templates-section"><div className="section-head"><div><div className="eyebrow">START WITH A STRONG POINT OF VIEW</div><h2>Templates with<br /><em>somewhere to go.</em></h2></div><Button variant="ghost" onClick={() => setLocation("/templates")}>Browse all templates <ArrowUpRight size={15} /></Button></div><div className="template-grid">{templates.map(t => <button className="template-card" key={t.name} onClick={() => setLocation("/store/solemate")}><div className="template-image" style={{ background: t.color }}><img src={t.image} alt={t.name} /><span className="template-arrow"><ArrowUpRight size={15} /></span></div><div className="template-meta"><span>{t.type}</span><strong>{t.name}</strong></div></button>)}</div></section>;
}

function PricingSection() {
  const [, setLocation] = useLocation();
  return <section id="pricing" className="pricing-section"><div className="section-head"><div><div className="eyebrow">SIMPLE TO START. ROOM TO GROW.</div><h2>Pick your pace.</h2></div><p>Every plan gives you the fundamentals. Upgrade when your ambition needs more runway.</p></div><div className="pricing-grid">{plans.slice(0, 4).map(plan => <div className={`price-card ${plan.id === "GROWTH" ? "featured" : ""}`} key={plan.id}>{plan.id === "GROWTH" && <span className="popular">MOST POPULAR</span>}<div className="price-top"><span>{plan.id}</span><span className="price-desc">{plan.description}</span></div><div className="price-number">{plan.price}<small>{plan.numericPrice > 0 ? "/ month" : "forever"}</small></div><Button variant={plan.id === "GROWTH" ? "coral" : "secondary"} onClick={() => setLocation("/onboarding")} className="full-btn">Start with {plan.id.toLowerCase()}</Button><div className="price-feature-list">{plan.features.map(f => <span key={f}><Check size={14} /> {f}</span>)}</div></div>)}</div></section>;
}

function HomeFooter() {
  const [, setLocation] = useLocation();
  return <footer className="public-footer"><div className="footer-main"><div><Brand inverse /><p>Commerce, with context.<br />Made for the businesses shaping what’s next.</p></div><div className="footer-links"><div><small>PRODUCT</small><a href="#product">Overview</a><a onClick={() => setLocation("/templates")}>Templates</a><a onClick={() => setLocation("/pricing")}>Pricing</a></div><div><small>COMPANY</small><a href="#why-naijashop">Why NaijaShop</a><a onClick={() => setLocation("/onboarding")}>Assisted setup</a><a href="mailto:hello@naijashop.demo">Contact</a></div><div><small>DEMO</small><a onClick={() => setLocation("/merchant")}>Merchant workspace</a><a onClick={() => setLocation("/store/solemate")}>Customer storefront</a><a onClick={() => setLocation("/admin")}>Super-admin</a></div></div></div><div className="footer-bottom"><span>© 2026 NaijaShop Systems</span><span>Built for Lagos. Ready for everywhere.</span><span>Privacy · Terms</span></div></footer>;
}

export function PublicSite() {
  return <div className="public-site"><PublicNav /><main><HomeHero /><LogoStrip /><FeatureBand /><ProductSection /><TemplatesSection /><PricingSection /><section className="cta-band"><div><div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>Build the business<br /><em>you keep imagining.</em></h2></div><Link href="/onboarding" className="btn btn-dark">Start for free <ArrowUpRight size={17} /></Link></section></main><HomeFooter /></div>;
}

function WorkspaceRail({ active, collapsed, onChange, onToggleCollapsed }: { active: string; collapsed: boolean; onChange: (value: string) => void; onToggleCollapsed: () => void }) {
  const groups = [{ label: "WORKSPACE", items: [["Overview", LayoutDashboard], ["Storefront", Store], ["Industry tools", Sparkles], ["Products", Package], ["Orders", ReceiptText], ["Customers", Users]] as const }, { label: "GROW", items: [["Analytics", BarChart3], ["WhatsApp", MessageCircle], ["AI assistant", Bot]] as const }, { label: "MANAGE", items: [["Team", Users], ["Billing", CreditCard], ["Settings", Settings2], ["Account", LockKeyhole]] as const }];
  return <aside className={`workspace-rail ${collapsed ? "rail-collapsed" : ""}`}><div className="rail-brand"><Brand /><button type="button" className="rail-collapse" onClick={onToggleCollapsed} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed}><ChevronDown size={14} /></button></div>{groups.map(group => <div className="rail-group" key={group.label}><small>{group.label}</small>{group.items.map(([name, Icon]) => <button key={name} className={active === name ? "active" : ""} onClick={() => onChange(name)}><Icon size={16} /><span>{name}</span>{name === "WhatsApp" && <i className="rail-badge">2</i>}</button>)}</div>)}<div className="rail-bottom"><div className="help-card"><CircleHelp size={16} /><div><strong>Need a hand?</strong><span>Visit help centre</span></div><ChevronRight size={14} /></div><div className="workspace-user"><div className="user-avatar">TO</div><div><strong>Tayo Oladimeji</strong><span>Owner · SoleMate</span></div><MoreHorizontal size={16} /></div></div></aside>;
}

function WorkspaceTopbar({ title, onMobileMenu, mobileOpen }: { title: string; onMobileMenu: () => void; mobileOpen: boolean }) {
  const { business, businesses } = useActiveBusiness();
  return <header className="workspace-topbar"><button className="workspace-mobile-trigger" onClick={onMobileMenu} aria-expanded={mobileOpen} aria-controls="merchant-navigation" aria-label={mobileOpen ? "Close workspace navigation" : "Open workspace navigation"}><Menu size={19} /></button><div><small>SOLE<span>MATE</span> / WORKSPACE</small><h1>{title}</h1></div><div className="topbar-actions">{businesses.length > 0 && <select className="business-switcher" aria-label="Switch business" value={business?.id ?? ""} onChange={event => setActiveBusinessId(Number(event.target.value))}>{businesses.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}<button className="icon-btn" aria-label="Search workspace"><Search size={17} /></button><button className="icon-btn notification" aria-label="Notifications"><Bell size={17} /><i /></button><Link className="view-store-btn" href="/store/solemate"><Eye size={15} /> View store</Link><div className="user-avatar">TO</div></div></header>;
}

function MetricCard({ label, value, change, note, tone = "default" }: { label: string; value: string; change?: string; note?: string; tone?: "default" | "green" | "coral" }) {
  return <div className={`metric-card metric-${tone}`}><div className="metric-label"><span>{label}</span><MoreHorizontal size={15} /></div><strong>{value}</strong>{change ? <span className="metric-change"><ArrowUpRight size={12} /> {change}</span> : <span className="metric-note">{note}</span>}</div>;
}

function SalesChart() {
  return <div className="panel sales-panel"><div className="panel-heading"><div><small className="eyebrow">THIS MONTH</small><h3>Sales performance</h3></div><button className="select-btn">Last 30 days <ChevronDown size={14} /></button></div><div className="sales-chart"><div className="chart-y"><span>₦1.2m</span><span>₦800k</span><span>₦400k</span><span>₦0</span></div><div className="sales-chart-main"><div className="sales-lines"><i /><i /><i /><i /></div><svg viewBox="0 0 700 220" preserveAspectRatio="none"><path d="M0,190 C35,178 60,188 90,165 S140,132 174,148 S220,115 247,131 S289,84 323,111 S359,72 390,95 S435,138 467,86 S512,69 542,76 S585,62 610,37 S660,54 700,22" fill="none" stroke="#f05d45" strokeWidth="3" /><path d="M0,190 C35,178 60,188 90,165 S140,132 174,148 S220,115 247,131 S289,84 323,111 S359,72 390,95 S435,138 467,86 S512,69 542,76 S585,62 610,37 S660,54 700,22 V220 H0Z" fill="url(#salesArea)" opacity=".12" /><defs><linearGradient id="salesArea" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f05d45" /><stop offset="1" stopColor="#f05d45" stopOpacity="0" /></linearGradient></defs></svg><div className="sales-axis"><span>01 Dec</span><span>08 Dec</span><span>15 Dec</span><span>22 Dec</span><span>31 Dec</span></div></div></div></div>;
}

function OrdersPanel({ orders, onFulfill }: { orders: DemoOrder[]; onFulfill: (id: string) => void }) {
  return <div className="panel orders-panel"><div className="panel-heading"><div><small className="eyebrow">OPERATIONS</small><h3>Recent orders</h3></div><button className="text-btn">View all <ArrowUpRight size={14} /></button></div><div className="orders-table"><div className="order-row table-head"><span>ORDER</span><span>CUSTOMER</span><span>ITEM</span><span>AMOUNT</span><span>STATUS</span><span /></div>{orders.slice(0, 4).map(order => <div className="order-row" key={order.id}><span className="order-id">{order.id}<small>{order.channel} · {order.time}</small></span><span>{order.customer}</span><span>{order.item}</span><strong>{formatNaira(order.amount)}</strong><button className={`status status-${order.status.toLowerCase()}`} onClick={() => order.status === "Paid" && onFulfill(order.id)}>{order.status === "Paid" ? <><span className="status-dot" /> Paid · click to process</> : <><span className="status-dot" /> {order.status}</>}</button><button className="row-more"><MoreHorizontal size={16} /></button></div>)}</div></div>;
}

function OverviewView({ onChange }: { onChange: (name: string) => void }) {
  const [orders, setOrders] = useState(readOrders());
  const handleFulfill = (id: string) => {
    const next = orders.map(order => order.id === id ? { ...order, status: "Processing" as const, time: "Just now" } : order);
    setOrders(next); saveOrders(next);
  };
  return <div className="overview-view"><div className="welcome-line"><div><span className="eyebrow">MONDAY, 08 DECEMBER 2026</span><h2>Welcome back. <span>✦</span></h2><p>Good morning, Tayo — here’s the shape of your business today.</p></div><Button variant="coral" onClick={() => onChange("AI assistant")}><Sparkles size={15} /> Ask Naija AI</Button></div><div className="metrics-grid"><MetricCard label="Revenue" value="₦1.18m" change="18.4% vs last month" tone="coral" /><MetricCard label="Orders" value="148" change="12.8% vs last month" tone="green" /><MetricCard label="Products sold" value="326" change="24.6% vs last month" /><MetricCard label="Est. gross profit" value="₦432k" note="Estimate · 36.6% margin" /></div><div className="overview-grid"><SalesChart /><div className="panel next-panel"><div className="panel-heading"><div><small className="eyebrow">YOUR NEXT MOVES</small><h3>Worth a look</h3></div><Sparkles size={16} className="coral-icon" /></div><div className="next-item"><div className="next-icon coral"><Package size={16} /></div><div><strong>Restock 2 products</strong><p>Transit Sock Pack is down to 2 units.</p><button onClick={() => onChange("Products")}>Review stock <ArrowUpRight size={13} /></button></div></div><div className="next-item"><div className="next-icon green"><MessageCircle size={16} /></div><div><strong>2 WhatsApp replies waiting</strong><p>Customers are asking about delivery.</p><button onClick={() => onChange("WhatsApp")}>Open inbox <ArrowUpRight size={13} /></button></div></div><div className="next-item"><div className="next-icon blue"><Tag size={16} /></div><div><strong>Turn browsers into buyers</strong><p>Your weekend edit has 24 saves.</p><button onClick={() => onChange("AI assistant")}>Draft a message <ArrowUpRight size={13} /></button></div></div></div></div><OrdersPanel orders={orders} onFulfill={handleFulfill} /></div>;
}

function ProductsView() {
  const [products, setProducts] = useState(readProducts());
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [saved, setSaved] = useState(false);
  const filtered = products.filter(product => product.name.toLowerCase().includes(query.toLowerCase()) || product.category.toLowerCase().includes(query.toLowerCase()) || product.sku.toLowerCase().includes(query.toLowerCase()));
  const openNewProduct = () => setEditing({ id: `new-${Date.now()}`, name: "", category: "Uncategorised", price: 0, stock: 0, image: "/assets/solemate-sneaker.webp", accent: "#f1ede8", status: "Out of stock", sku: `SM-NEW-${products.length + 1}` });
  const saveProduct = () => {
    if (!editing?.name.trim() || editing.price <= 0) return;
    const next = products.some(product => product.id === editing.id) ? products.map(product => product.id === editing.id ? editing : product) : [editing, ...products];
    setProducts(next); saveProducts(next); setEditing(null); setSaved(true); window.setTimeout(() => setSaved(false), 2200);
  };
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">CATALOGUE / PERSISTED DEMO RECORDS</span><h2>Products</h2><p>Keep your catalogue clean, current and ready to sell.</p></div><div className="subview-actions">{saved && <Pill tone="green"><Check size={12} /> Saved to demo catalogue</Pill>}<Button variant="coral" onClick={openNewProduct}><Plus size={15} /> Add product</Button></div></div><div className="subview-stats"><div><span>Total products</span><strong>{products.length}</strong></div><div><span>Low stock</span><strong className="coral-text">{products.filter(p => p.status === "Low stock").length}</strong></div><div><span>Catalog value</span><strong>{formatNaira(products.reduce((sum, product) => sum + product.price * product.stock, 0))}</strong></div><div><span>Persistence</span><strong>Local demo</strong></div></div><div className="toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products, SKU or category" /></div><button className="filter-btn"><Filter size={15} /> Filters</button><button className="filter-btn">All categories <ChevronDown size={14} /></button></div><div className="product-table panel"><div className="product-table-head"><span>PRODUCT</span><span>SKU</span><span>PRICE</span><span>STOCK</span><span>STATUS</span><span /></div>{filtered.map(product => <div className="product-row" key={product.id}><div className="product-name-cell"><div className="table-product-image" style={{ background: product.accent }}><img src={product.image} alt="" /></div><div><strong>{product.name}</strong><span>{product.category}</span></div></div><span className="mono">{product.sku}</span><strong>{formatNaira(product.price)}</strong><span className={product.stock < 10 ? "coral-text" : ""}>{product.stock} units</span><Pill tone={product.status === "Low stock" ? "coral" : product.status === "Out of stock" ? "neutral" : "green"}><span className="status-dot" /> {product.status}</Pill><button className="row-more" onClick={() => setEditing(product)} aria-label={`Edit ${product.name}`}><MoreHorizontal size={16} /></button></div>)}</div>{editing && <div className="editor-overlay" onClick={() => setEditing(null)}><div className="editor-card" onClick={event => event.stopPropagation()}><button className="drawer-close" onClick={() => setEditing(null)}><X size={17} /></button><span className="eyebrow">PRODUCT RECORD / DEMO PERSISTENCE</span><h3>{editing.id.startsWith("new-") ? "Add a product" : "Edit product"}</h3><div className="editor-grid"><label>Product name<input value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })} placeholder="e.g. Atlas Runner — Onyx" /></label><label>Category<input value={editing.category} onChange={event => setEditing({ ...editing, category: event.target.value })} /></label><label>Price (₦)<input type="number" min="1" value={editing.price || ""} onChange={event => { const price = Number(event.target.value); setEditing({ ...editing, price, status: editing.stock > 0 ? "In stock" : "Out of stock" }); }} /></label><label>Stock on hand<input type="number" min="0" value={editing.stock} onChange={event => { const stock = Number(event.target.value); setEditing({ ...editing, stock, status: stock === 0 ? "Out of stock" : stock < 10 ? "Low stock" : "In stock" }); }} /></label><label>SKU<input value={editing.sku} onChange={event => setEditing({ ...editing, sku: event.target.value })} /></label><label>Image<input value={editing.image} onChange={event => setEditing({ ...editing, image: event.target.value })} /></label></div><p className="editor-note"><LockKeyhole size={12} /> This Preview saves the record locally. Production writes will move through the tenant-scoped API.</p><div className="editor-actions"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button variant="coral" onClick={saveProduct} disabled={!editing.name.trim() || editing.price <= 0}><Check size={14} /> Save product</Button></div></div></div>}</div>;
}

function OrdersView() {
  const [orders, setOrders] = useState(readOrders());
  const process = (id: string) => { const next = orders.map(o => o.id === id ? { ...o, status: o.status === "Paid" ? "Processing" as const : o.status } : o); setOrders(next); saveOrders(next); };
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">COMMERCE</span><h2>Orders</h2><p>One timeline from checkout to doorstep.</p></div><Button variant="secondary"><Filter size={15} /> Filter orders</Button></div><div className="order-summary-strip"><div><span>All orders</span><strong>{orders.length}</strong></div><div><span>Needs processing</span><strong className="coral-text">{orders.filter(o => o.status === "Paid").length}</strong></div><div><span>In transit</span><strong>3</strong></div><div><span>Delivered this month</span><strong>106</strong></div></div><div className="panel full-orders-panel"><div className="orders-table"><div className="order-row table-head"><span>ORDER</span><span>CUSTOMER</span><span>ITEM</span><span>AMOUNT</span><span>STATUS</span><span /></div>{orders.map(order => <div className="order-row" key={order.id}><span className="order-id">{order.id}<small>{order.channel} · {order.time}</small></span><span>{order.customer}</span><span>{order.item}</span><strong>{formatNaira(order.amount)}</strong><button className={`status status-${order.status.toLowerCase()}`} onClick={() => process(order.id)}><span className="status-dot" /> {order.status}</button><button className="row-more"><MoreHorizontal size={16} /></button></div>)}</div></div></div>;
}

function BuilderView() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const { business: activeBusiness } = useActiveBusiness();
  const activeBusinessId = activeBusiness?.id;
  const storefrontSettingsQuery = trpc.storefront.settings.useQuery({ businessId: activeBusinessId || 0 }, { enabled: !!activeBusinessId });
  const saveStorefrontDraft = trpc.storefront.saveDraft.useMutation();
  const publishStorefront = trpc.storefront.publish.useMutation();
  const uploadStorefrontImage = trpc.storefront.uploadImage.useMutation();
  const selectedTemplateId = storefrontSettingsQuery.data?.config.templateId || "";
  const selectedSnapshot = storefrontSettingsQuery.data?.config.templateSnapshot as MarketplaceTemplate | undefined;
  const selectedTemplateQuery = trpc.templates.getPublished.useQuery({ id: selectedTemplateId }, { enabled: !!selectedTemplateId && !selectedSnapshot });
  const selectedTemplate = (selectedSnapshot || selectedTemplateQuery.data) as MarketplaceTemplate | undefined;
  const [draft, setDraft] = useState<BuilderDraft>(readBuilderDraft());
  const appliedTemplateRef = useRef("");
  useEffect(() => {
    if (!selectedSnapshot || !storefrontSettingsQuery.data) return;
    const key = `${selectedSnapshot.id}:${selectedSnapshot.version}`;
    if (appliedTemplateRef.current === key) return;
    appliedTemplateRef.current = key;
    const settings = storefrontSettingsQuery.data?.config;
    const names = settings?.sections?.length ? settings.sections : selectedSnapshot.designConfig.sections;
    const hidden = new Set(settings?.hiddenSections ?? []);
    const sections = names.map((name, index) => ({ id: `template-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, visible: !hidden.has(name) }));
    setDraft(current => ({
      ...current, template: selectedSnapshot.name, sections,
      heroTitle: settings?.heroTitle || selectedSnapshot.sampleContent?.heroTitle || current.heroTitle,
      heroSubtitle: settings?.heroSubtitle ?? selectedSnapshot.sampleContent?.heroSubtitle ?? current.heroSubtitle,
      ctaLabel: settings?.ctaLabel ?? selectedSnapshot.sampleContent?.ctaLabel ?? current.ctaLabel,
      primaryColor: settings?.primaryColor ?? selectedSnapshot.designConfig.palette?.[0] ?? current.primaryColor,
      accentColor: settings?.accentColor ?? selectedSnapshot.designConfig.palette?.[2] ?? current.accentColor,
      fontFamily: settings?.fontFamily ?? selectedSnapshot.designConfig.font ?? current.fontFamily,
      heroLayout: settings?.heroLayout ?? current.heroLayout ?? "split",
      showAnnouncement: settings?.showAnnouncement ?? current.showAnnouncement ?? true,
      logoUrl: settings?.logoUrl ?? current.logoUrl,
      faviconUrl: settings?.faviconUrl ?? current.faviconUrl,
      brandDescription: settings?.brandDescription ?? current.brandDescription,
      contactEmail: settings?.contactEmail ?? current.contactEmail,
      contactPhone: settings?.contactPhone ?? current.contactPhone,
      socialLinks: settings?.socialLinks?.length ? settings.socialLinks.map(link => `${link.label}|${link.url}`).join("\n") : current.socialLinks,
      heroImageUrl: settings?.heroImageUrl ?? current.heroImageUrl,
      sectionImageStory: settings?.sectionImages?.story ?? current.sectionImageStory,
      sectionImageProduct: settings?.sectionImages?.product ?? current.sectionImageProduct,
      sectionImageDetail: settings?.sectionImages?.detail ?? current.sectionImageDetail,
      galleryImages: settings?.galleryImages?.length ? settings.galleryImages.join("\n") : current.galleryImages,
      imageFocalPoint: settings?.imageFocalPoint ?? current.imageFocalPoint,
      announcement: settings?.announcement ?? current.announcement,
      aboutTitle: settings?.aboutTitle ?? current.aboutTitle,
      aboutBody: settings?.aboutBody ?? current.aboutBody,
      footerNote: settings?.footerNote ?? current.footerNote,
      navigationLinks: settings?.navigationLinks?.length ? settings.navigationLinks.map(link => `${link.label}|${link.href}`).join("\n") : current.navigationLinks,
      pages: settings?.pagesContent?.length ? settings.pagesContent.map(page => `${page.name}|${page.description}|${page.visible}`).join("\n") : current.pages,
      status: current.status === "PUBLISHED" ? "PREVIEW" : current.status, updatedAt: "Template configuration loaded",
    }));
  }, [selectedSnapshot?.id, selectedSnapshot?.version, storefrontSettingsQuery.data?.config.templateId, storefrontSettingsQuery.data?.config.heroTitle]);
  const [instruction, setInstruction] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const suggestions: Record<string, string> = { "Footwear / Atelier": "Make product cards feel more editorial — larger imagery, quieter labels and a warm limestone canvas.", "Clothing / Editorial": "Use a sharper black-and-cream layout with more room for lookbook photography.", "Beauty / Ritual": "Bring in softer spacing, rounded product cards and a calm skincare palette." };
  const updateDraft = (patch: Partial<BuilderDraft>) => setDraft(current => ({ ...current, ...patch, status: patch.status || "DRAFT", updatedAt: "Unsaved changes" }));
  const uploadImageFile = (file: File | undefined, field: "logoUrl" | "heroImageUrl") => {
    if (!file || !activeBusinessId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const contentType = file.type as "image/jpeg" | "image/png" | "image/webp" | "image/avif";
      uploadStorefrontImage.mutate({ businessId: activeBusinessId, fileName: file.name, contentType, dataBase64: String(reader.result || "") }, {
        onSuccess: result => { updateDraft({ [field]: result.url }); setNotice("Image uploaded. Save the draft to keep it."); },
        onError: error => setNotice(error.message),
      });
    };
    reader.readAsDataURL(file);
  };
  const persistDraft = (status: BuilderDraft["status"] = "DRAFT") => {
    if (!activeBusinessId || !storefrontSettingsQuery.data) {
      setNotice("Your storefront settings are still loading. Try again in a moment.");
      return;
    }
    const baseConfig = storefrontSettingsQuery.data.config;
    const parsePairs = (value: string | undefined, separator: "|") => (value || "").split("\n").map(line => line.split(separator)).filter(parts => parts[0]?.trim()).map(parts => ({ label: parts[0].trim(), value: (parts[1] || "").trim() }));
    const socialLinks = parsePairs(draft.socialLinks, "|").filter(link => link.value).map(link => ({ label: link.label, url: link.value }));
    const navigationLinks = parsePairs(draft.navigationLinks, "|").filter(link => link.value).map(link => ({ label: link.label, href: link.value }));
    const pagesContent = (draft.pages || "").split("\n").map(line => line.split("|")).filter(parts => parts[0]?.trim()).map(parts => ({ name: parts[0].trim(), description: (parts[1] || "").trim(), visible: parts[2]?.trim() !== "false" }));
    const galleryImages = (draft.galleryImages || "").split("\n").map(value => value.trim()).filter(Boolean);
    const config = {
      ...baseConfig,
      templateId: selectedTemplate?.id ?? baseConfig.templateId,
      sections: draft.sections.filter(section => section.visible).map(section => section.name),
      hiddenSections: draft.sections.filter(section => !section.visible).map(section => section.name),
      heroTitle: draft.heroTitle || baseConfig.heroTitle,
      heroSubtitle: draft.heroSubtitle ?? baseConfig.heroSubtitle,
      ctaLabel: draft.ctaLabel || baseConfig.ctaLabel,
      primaryColor: draft.primaryColor || baseConfig.primaryColor,
      accentColor: draft.accentColor || baseConfig.accentColor,
      fontFamily: draft.fontFamily || baseConfig.fontFamily,
      heroLayout: draft.heroLayout ?? baseConfig.heroLayout,
      showAnnouncement: draft.showAnnouncement ?? baseConfig.showAnnouncement,
      logoUrl: draft.logoUrl || baseConfig.logoUrl,
      faviconUrl: draft.faviconUrl || baseConfig.faviconUrl,
      brandDescription: draft.brandDescription ?? baseConfig.brandDescription,
      contactEmail: draft.contactEmail || baseConfig.contactEmail,
      contactPhone: draft.contactPhone || baseConfig.contactPhone,
      socialLinks: socialLinks.length ? socialLinks : baseConfig.socialLinks,
      heroImageUrl: draft.heroImageUrl || baseConfig.heroImageUrl,
      sectionImages: {
        ...(baseConfig.sectionImages || {}),
        ...(draft.sectionImageStory ? { story: draft.sectionImageStory } : {}),
        ...(draft.sectionImageProduct ? { product: draft.sectionImageProduct } : {}),
        ...(draft.sectionImageDetail ? { detail: draft.sectionImageDetail } : {}),
      },
      galleryImages: galleryImages.length ? galleryImages : baseConfig.galleryImages,
      imageFocalPoint: draft.imageFocalPoint || baseConfig.imageFocalPoint,
      announcement: draft.announcement || baseConfig.announcement,
      aboutTitle: draft.aboutTitle || baseConfig.aboutTitle,
      aboutBody: draft.aboutBody || baseConfig.aboutBody,
      footerNote: draft.footerNote || baseConfig.footerNote,
      navigationLinks: navigationLinks.length ? navigationLinks : baseConfig.navigationLinks,
      pagesContent: pagesContent.length ? pagesContent : baseConfig.pagesContent,
    };
    const next = { ...draft, status, updatedAt: "Just now" };
    const onSuccess = async () => {
      setDraft(next);
      saveBuilderDraft(next);
      await utils.storefront.settings.invalidate({ businessId: activeBusinessId });
      setNotice(status === "PUBLISHED" ? "Your storefront is live." : status === "PREVIEW" ? "Preview saved to your storefront draft." : "Storefront draft saved.");
    };
    const onError = (error: { message: string }) => setNotice(error.message);
    if (status === "PUBLISHED") {
      publishStorefront.mutate({ businessId: activeBusinessId, config }, { onSuccess, onError });
    } else {
      saveStorefrontDraft.mutate({ businessId: activeBusinessId, config }, { onSuccess, onError });
    }
  };
  const moveSection = (id: string, direction: -1 | 1) => { const index = draft.sections.findIndex(section => section.id === id); const target = index + direction; if (index < 0 || target < 0 || target >= draft.sections.length) return; const sections = [...draft.sections]; [sections[index], sections[target]] = [sections[target], sections[index]]; updateDraft({ sections }); };
  const toggleSection = (id: string) => updateDraft({ sections: draft.sections.map(section => section.id === id ? { ...section, visible: !section.visible } : section) });
  const duplicateSection = (id: string) => { const section = draft.sections.find(item => item.id === id); if (!section) return; updateDraft({ sections: [...draft.sections, { ...section, id: `${id}-${draft.sections.length + 1}`, name: `${section.name} copy` }] }); };
  return <div className="builder-view"><div className="subview-head"><div><span className="eyebrow">STOREFRONT STUDIO / {draft.status}</span><h2>Build a storefront that feels like you.</h2><p>Choose a starting point, edit the page structure, then save a draft before publishing.</p></div><div className="builder-head-actions"><Pill tone={draft.status === "PUBLISHED" ? "green" : draft.status === "PREVIEW" ? "blue" : "coral"}><span className="status-dot" /> {draft.status}</Pill>{notice && <span className="save-feedback"><Check size={12} /> {notice}</span>}<Button variant="secondary" onClick={() => persistDraft("PREVIEW")} disabled={!activeBusinessId || storefrontSettingsQuery.isLoading || saveStorefrontDraft.isPending || publishStorefront.isPending}><Eye size={15} /> Save preview</Button><Button variant="coral" onClick={() => persistDraft("PUBLISHED")} disabled={!activeBusinessId || storefrontSettingsQuery.isLoading || saveStorefrontDraft.isPending || publishStorefront.isPending}><Globe2 size={15} /> {publishStorefront.isPending ? "Publishing…" : "Publish"}</Button></div></div><div className="builder-layout"><div className="builder-controls"><div className="control-section"><div className="control-label"><span>STARTING POINT</span><MoreHorizontal size={15} /></div><div className="template-picker">{selectedTemplate ? <div className="selected-template-card"><strong>{selectedTemplate.name}</strong><span>{selectedTemplate.industryName} · {selectedTemplate.style}</span><button onClick={() => setLocation("/templates")}>Change template <ArrowUpRight size={12}/></button><div className="template-handoff" data-testid="builder-template-handoff"><span>BUILDER CONFIGURATION LOADED</span><dl><div><dt>Template version</dt><dd>v{selectedTemplate.version}</dd></div><div><dt>Industry</dt><dd>{selectedTemplate.industryName}</dd></div><div><dt>Pages</dt><dd>{(selectedTemplate.supportedPages || []).join(", ")}</dd></div><div><dt>Modules</dt><dd>{selectedTemplate.designConfig.modules.slice(0, 5).join(", ")}</dd></div><div><dt>Features</dt><dd>{selectedTemplate.supportedFeatures.slice(0, 5).join(", ")}</dd></div></dl><p>{selectedTemplate.designConfig.sections.length} sections and sample content transferred from the marketplace.</p></div></div> : Object.keys(suggestions).map(name => <button key={name} className={draft.template === name ? "selected" : ""} onClick={() => updateDraft({ template: name })}><div className="picker-thumb"><img src={name.startsWith("Footwear") ? "/assets/solemate-sneaker.webp" : name.startsWith("Beauty") ? "/assets/nuru-skincare.jpeg" : "/assets/loom-editorial.jpg"} alt="" /></div><span>{name}</span>{draft.template === name && <Check size={14} />}</button>)}</div></div><div className="control-section"><div className="control-label"><span>PAGE SECTIONS / {draft.sections.filter(section => section.visible).length} VISIBLE</span><Plus size={15} /></div><div className="section-editor-list">{draft.sections.map((section, index) => <div className={`section-editor-row ${section.visible ? "" : "hidden"}`} key={section.id}><button onClick={() => toggleSection(section.id)} aria-label={section.visible ? `Hide ${section.name}` : `Show ${section.name}`}><Eye size={13} /></button><span>{section.name}</span><button onClick={() => moveSection(section.id, -1)} disabled={index === 0}>↑</button><button onClick={() => moveSection(section.id, 1)} disabled={index === draft.sections.length - 1}>↓</button><button onClick={() => duplicateSection(section.id)} aria-label={`Duplicate ${section.name}`}><Plus size={13} /></button></div>)}</div><Button variant="secondary" onClick={() => persistDraft()}><Check size={13} /> Save draft</Button></div><div className="control-section ai-editor"><div className="control-label"><span><WandSparkles size={14} /> ASK NAIJA AI</span><Pill tone="blue">BETA</Pill></div><p>Describe the feeling you want. Naija AI will suggest a direction — you stay in control.</p><textarea value={instruction} onChange={e => setInstruction(e.target.value)} placeholder="e.g. Make my website look more luxurious..." /><Button variant="dark" onClick={() => setSuggestion(instruction || suggestions[draft.template] || suggestions["Footwear / Atelier"])}><Sparkles size={14} /> Suggest changes</Button>{suggestion && <div className="ai-suggestion"><div className="suggestion-head"><span><Sparkles size={13} /> Suggested direction</span><button onClick={() => setSuggestion(null)}><X size={13} /></button></div><p>{suggestion}</p><div className="suggestion-actions"><Button variant="coral" onClick={() => { updateDraft({ status: "PREVIEW" }); setNotice("Suggestion applied to draft preview"); }}><Check size={13} /> Apply to preview</Button><button onClick={() => setSuggestion(null)}>Not this one</button></div></div>}</div><div className="control-section brand-control"><div className="control-label"><span>CONTENT & BRAND</span><MoreHorizontal size={15} /></div><div className="builder-field-grid"><label>Hero title<input value={draft.heroTitle ?? ""} onChange={event => updateDraft({ heroTitle: event.target.value })} /></label><label>Hero subtitle<textarea rows={2} value={draft.heroSubtitle ?? ""} onChange={event => updateDraft({ heroSubtitle: event.target.value })} /></label><label>Button label<input value={draft.ctaLabel ?? ""} onChange={event => updateDraft({ ctaLabel: event.target.value })} /></label><label>Type system<select value={draft.fontFamily ?? "sans"} onChange={event => updateDraft({ fontFamily: event.target.value as "serif" | "sans" | "display" })}><option value="serif">Serif editorial</option><option value="sans">Sans modern</option><option value="display">Display bold</option></select></label><label>Hero layout<select value={draft.heroLayout ?? "split"} onChange={event => updateDraft({ heroLayout: event.target.value as "split" | "center" | "image" })}><option value="split">Split</option><option value="center">Centered</option><option value="image">Image-led</option></select></label><label className="builder-check"><input type="checkbox" checked={draft.showAnnouncement ?? true} onChange={event => updateDraft({ showAnnouncement: event.target.checked })} /> Show announcement bar</label><div className="color-row"><label>Primary<input type="color" value={draft.primaryColor ?? "#292823"} onChange={event => updateDraft({ primaryColor: event.target.value })} /></label><label>Accent<input type="color" value={draft.accentColor ?? "#f05d45"} onChange={event => updateDraft({ accentColor: event.target.value })} /></label></div><label className="builder-span">Brand description<textarea rows={2} value={draft.brandDescription ?? ""} onChange={event => updateDraft({ brandDescription: event.target.value })} placeholder="What the business stands for" /></label><label>Logo URL<input value={draft.logoUrl ?? ""} onChange={event => updateDraft({ logoUrl: event.target.value })} placeholder="https://… or /assets/…" /></label><label>Favicon URL<input value={draft.faviconUrl ?? ""} onChange={event => updateDraft({ faviconUrl: event.target.value })} placeholder="https://… or /assets/…" /></label><label>Contact email<input value={draft.contactEmail ?? ""} onChange={event => updateDraft({ contactEmail: event.target.value })} placeholder="hello@business.ng" /></label><label>Contact phone<input value={draft.contactPhone ?? ""} onChange={event => updateDraft({ contactPhone: event.target.value })} placeholder="+234…" /></label><label className="builder-span">Social links (Label|URL per line)<textarea rows={3} value={draft.socialLinks ?? ""} onChange={event => updateDraft({ socialLinks: event.target.value })} /></label><label>Hero image URL<input value={draft.heroImageUrl ?? ""} onChange={event => updateDraft({ heroImageUrl: event.target.value })} /></label><label>Story image URL<input value={draft.sectionImageStory ?? ""} onChange={event => updateDraft({ sectionImageStory: event.target.value })} /></label><label>Product image URL<input value={draft.sectionImageProduct ?? ""} onChange={event => updateDraft({ sectionImageProduct: event.target.value })} /></label><label>Detail image URL<input value={draft.sectionImageDetail ?? ""} onChange={event => updateDraft({ sectionImageDetail: event.target.value })} /></label><label className="builder-span">Gallery image URLs (one per line)<textarea rows={3} value={draft.galleryImages ?? ""} onChange={event => updateDraft({ galleryImages: event.target.value })} /></label><label>Image focal point<input value={draft.imageFocalPoint ?? "50% 50%"} onChange={event => updateDraft({ imageFocalPoint: event.target.value })} placeholder="50% 50%" /></label><label className="builder-span">Announcement<input value={draft.announcement ?? ""} onChange={event => updateDraft({ announcement: event.target.value })} /></label><label className="builder-span">About title<input value={draft.aboutTitle ?? ""} onChange={event => updateDraft({ aboutTitle: event.target.value })} /></label><label className="builder-span">About body<textarea rows={3} value={draft.aboutBody ?? ""} onChange={event => updateDraft({ aboutBody: event.target.value })} /></label><label className="builder-span">Footer note<input value={draft.footerNote ?? ""} onChange={event => updateDraft({ footerNote: event.target.value })} /></label><label className="builder-span">Navigation links (Label|#anchor per line)<textarea rows={4} value={draft.navigationLinks ?? ""} onChange={event => updateDraft({ navigationLinks: event.target.value })} /></label><label className="builder-span">Pages (Name|description|visible per line)<textarea rows={4} value={draft.pages ?? ""} onChange={event => updateDraft({ pages: event.target.value })} /></label><label className="builder-span">Upload logo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => uploadImageFile(event.target.files?.[0], "logoUrl")} /></label><label className="builder-span">Upload hero image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => uploadImageFile(event.target.files?.[0], "heroImageUrl")} /></label></div></div></div><div className={`builder-preview device-${draft.device}`}><div className="preview-toolbar"><div className="device-toggle"><button className={draft.device === "desktop" ? "active" : ""} onClick={() => updateDraft({ device: "desktop" })}><MonitorIcon /></button><button className={draft.device === "tablet" ? "active" : ""} onClick={() => updateDraft({ device: "tablet" })}><span className="tablet-icon" /></button><button className={draft.device === "mobile" ? "active" : ""} onClick={() => updateDraft({ device: "mobile" })}><PhoneIcon /></button></div><span><span className="pulse-dot" /> {draft.status === "PUBLISHED" ? "Published preview" : "Unsaved draft preview"}</span><Link className="preview-open" href={activeBusiness?.slug ? `/store/${activeBusiness.slug}` : "/merchant"}><ExternalLink size={14} /> Open storefront</Link></div><div className="store-preview" hidden={!!selectedTemplate}><div className="store-preview-nav"><strong>SOLE<span>MATE</span></strong><div><span>New arrivals</span><span>Footwear</span><span>Stories</span></div><div><Search size={14} /><ShoppingBag size={14} /></div></div><div className="store-hero-preview"><div><small>THE EVERYDAY EDIT / 2026</small><h3>Move like<br /><em>you mean it.</em></h3><p>Thoughtfully made footwear for full days and the in-between.</p><button>Shop the edit <ArrowUpRight size={14} /></button></div><div className="preview-hero-image"><img src="/assets/solemate-sneaker.webp" alt="SoleMate footwear" /></div></div><div className="preview-products"><div className="preview-section-title"><span>THE LATEST DROP</span><a>View all <ArrowUpRight size={13} /></a></div><div className="preview-product-grid">{demoProducts.slice(0, 3).map(product => <div key={product.id}><div className="preview-product-image" style={{ background: product.accent }}><img src={product.image} alt="" /></div><span>{product.category}</span><strong>{product.name}</strong><small>{formatNaira(product.price)}</small></div>)}</div></div></div>{selectedTemplate && <TemplateSiteRenderer template={selectedTemplate} subcategories={selectedTemplate.industrySubcategories} device={draft.device} sections={draft.sections.filter(section => section.visible).map(section => section.name)} hiddenSections={draft.sections.filter(section => !section.visible).map(section => section.name)} heroTitle={draft.heroTitle} heroSubtitle={draft.heroSubtitle} ctaLabel={draft.ctaLabel} primaryColor={draft.primaryColor} accentColor={draft.accentColor} fontFamily={draft.fontFamily} heroLayout={draft.heroLayout} showAnnouncement={draft.showAnnouncement} logoUrl={draft.logoUrl || storefrontSettingsQuery.data?.config.logoUrl || null} heroImageUrl={draft.heroImageUrl || storefrontSettingsQuery.data?.config.heroImageUrl || null} sectionImages={{ ...(storefrontSettingsQuery.data?.config.sectionImages || {}), ...(draft.sectionImageStory ? { story: draft.sectionImageStory } : {}), ...(draft.sectionImageProduct ? { product: draft.sectionImageProduct } : {}), ...(draft.sectionImageDetail ? { detail: draft.sectionImageDetail } : {}) }} galleryImages={(draft.galleryImages || "").split("\n").map(value => value.trim()).filter(Boolean)} imageFocalPoint={draft.imageFocalPoint || storefrontSettingsQuery.data?.config.imageFocalPoint || "50% 50%"} announcement={draft.announcement || storefrontSettingsQuery.data?.config.announcement} navigationLinks={(draft.navigationLinks || "").split("\n").map(line => line.split("|")).filter(parts => parts[0]?.trim()).map(parts => ({ label: parts[0].trim(), href: (parts[1] || "#").trim() }))} contactEmail={draft.contactEmail || storefrontSettingsQuery.data?.config.contactEmail || null} contactPhone={draft.contactPhone || storefrontSettingsQuery.data?.config.contactPhone || null} socialLinks={(draft.socialLinks || "").split("\n").map(line => line.split("|")).filter(parts => parts[0]?.trim() && parts[1]?.trim()).map(parts => ({ label: parts[0].trim(), url: parts[1].trim() }))} brandDescription={draft.brandDescription || storefrontSettingsQuery.data?.config.brandDescription || ""} />}</div></div></div>;
}
function MonitorIcon() { return <span className="monitor-icon" />; }
function PhoneIcon() { return <span className="phone-icon" />; }

function AssistantView() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([{ role: "assistant", text: "Morning, Tayo. I’m across SoleMate’s products, orders and policies. What would you like to know?" }]);
  const ask = (text = question) => { if (!text.trim()) return; setMessages([...messages, { role: "user", text }, { role: "assistant", text: askAssistant(text) }]); setQuestion(""); };
  const prompts = ["How much did I sell today?", "Which products are running low?", "Show my best-selling products.", "Write a promotional message"];
  return <div className="assistant-view"><div className="subview-head"><div><span className="eyebrow">NAIJA AI</span><h2>Your business, in plain English.</h2><p>Answers are grounded in your records. Actions always wait for your say-so.</p></div><Pill tone="blue"><Sparkles size={12} /> Business context on</Pill></div><div className="assistant-layout"><div className="assistant-chat panel"><div className="chat-head"><div className="ai-avatar"><Sparkles size={16} /></div><div><strong>Naija AI</strong><span>Grounded in SoleMate · Updated 2 mins ago</span></div><span className="chat-live"><i /> Ready</span></div><div className="chat-messages">{messages.map((message, i) => <div key={i} className={`message ${message.role}`}><div className="message-avatar">{message.role === "assistant" ? <Sparkles size={13} /> : "TO"}</div><div><p>{message.text}</p>{message.role === "assistant" && i > 0 && <span className="source-tag"><FileText size={11} /> Based on orders & inventory</span>}</div></div>)}</div><div className="quick-prompts">{prompts.map(prompt => <button key={prompt} onClick={() => ask(prompt)}>{prompt}</button>)}</div><form className="chat-input" onSubmit={e => { e.preventDefault(); ask(); }}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about your business..." /><button type="submit"><Send size={16} /></button></form><small className="chat-disclaimer"><LockKeyhole size={11} /> Naija AI can suggest actions. You approve before anything changes.</small></div><div className="assistant-side"><div className="panel context-panel"><div className="panel-heading"><div><small className="eyebrow">BUSINESS CONTEXT</small><h3>What I can see</h3></div><Settings2 size={15} /></div>{["Products & inventory", "Orders & revenue", "Delivery policy", "Business profile"].map((item, i) => <div className="context-row" key={item}><span className={`context-icon c-${i}`}><Check size={13} /></span><span>{item}</span><ChevronRight size={14} /></div>)}</div><div className="panel action-panel"><Sparkles size={18} className="coral-icon" /><h3>Need a nudge?</h3><p>I can draft a restock list or a customer message. You’ll review it before it goes anywhere.</p><Button variant="secondary" onClick={() => ask("Write a promotional message")}>Try a safe action <ArrowUpRight size={14} /></Button></div></div></div></div>;
}

function WhatsAppView() {
  const [human, setHuman] = useState(false);
  const [selected, setSelected] = useState("Adaeze Okafor");
  const [messages, setMessages] = useState<DemoWhatsAppMessage[]>(readWhatsAppMessages());
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const conversations = [{ name: "Adaeze Okafor", initials: "AO", text: "Is the Atlas Runner available in size 41?", meta: "2 min ago · Product enquiry" }, { name: "Femi Adebayo", initials: "FA", text: "How long to deliver to Yaba?", meta: "48 min ago · Delivery enquiry" }, { name: "Chioma Nwosu", initials: "CN", text: "Thanks, received my order!", meta: "Yesterday · Order status" }];
  const send = () => { if (!draft.trim()) return; const next = [...messages, { id: `wa-${messages.length + 1}`, conversation: selected, role: human ? "human" as const : "assistant" as const, text: draft.trim(), time: "Now" }]; setMessages(next); saveWhatsAppMessages(next); setDraft(""); };
  const handover = () => { if (window.confirm("Hand this simulated conversation to a human operator?")) { setHuman(value => !value); setNotice(human ? "AI simulation resumed" : "Human handover recorded"); window.setTimeout(() => setNotice(""), 2200); } };
  const selectedMessages = messages.filter(message => message.conversation === selected);
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">CONVERSATIONS / SIMULATION</span><h2>WhatsApp, without the guesswork.</h2><p>Official Cloud API architecture, with a safe simulation for your demo.</p></div><div className="subview-actions">{notice && <Pill tone="green"><Check size={12} /> {notice}</Pill>}<Button variant="secondary" onClick={() => setNotice("Live Cloud API needs credentials and webhook verification")}><Settings2 size={15} /> Configure</Button></div></div><div className="integration-banner"><div className="integration-icon"><MessageCircle size={19} /></div><div><strong>Simulation mode</strong><p>Connect a WhatsApp Business phone number to move from demo conversations to live Cloud API messages.</p></div><Pill tone="coral">SIMULATED</Pill><Button variant="dark" onClick={() => setNotice("Needs setup: official Cloud API credentials")}>Connect account <ArrowUpRight size={14} /></Button></div><div className="whatsapp-layout"><div className="panel inbox-panel"><div className="inbox-head"><div><small className="eyebrow">INBOX</small><h3>Customer conversations <span>{conversations.length}</span></h3></div><button className="filter-btn"><Filter size={14} /> Filter</button></div><div className="conversation-list">{conversations.map(conversation => <button key={conversation.name} className={`conversation ${selected === conversation.name ? "active" : ""}`} onClick={() => setSelected(conversation.name)}><div className="conversation-avatar">{conversation.initials}</div><div><strong>{conversation.name}</strong><p>{conversation.text}</p><small>{conversation.meta}</small></div>{selected !== conversation.name && <span className="unread-dot" />}</button>)}</div></div><div className="panel conversation-panel"><div className="conversation-head"><div className="conversation-avatar">{conversations.find(item => item.name === selected)?.initials}</div><div><strong>{selected}</strong><span>Customer since Aug 2026 · WhatsApp simulation</span></div><button className="human-toggle" onClick={handover}>{human ? <><Check size={14} /> Human mode on</> : <>Hand over <ArrowUpRight size={13} /></>}</button></div><div className="conversation-messages">{selectedMessages.map(message => <div key={message.id} className={`wa-message ${message.role === "customer" ? "customer" : "bot"}`}>{message.text}<small>{message.time} · {message.role === "human" ? "Tayo" : message.role === "assistant" ? "Naija AI" : "Customer"}</small></div>)}</div><div className="conversation-compose"><input value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter") send(); }} placeholder={human ? "Reply as Tayo..." : "Simulation reply..."} /><button onClick={send} aria-label="Send simulated message"><Send size={15} /></button></div></div><div className="panel usage-panel"><div className="panel-heading"><div><small className="eyebrow">USAGE</small><h3>December allowance</h3></div><MoreHorizontal size={15} /></div><div className="usage-number"><strong>142</strong><span>/ 500 messages</span></div><div className="usage-bar"><i style={{ width: "28%" }} /></div><div className="usage-row"><span>AI replies</span><strong>118</strong></div><div className="usage-row"><span>Human handovers</span><strong>24</strong></div><div className="usage-row"><span>Est. cost</span><strong>₦6,840</strong></div><small className="usage-note">Allowance and cost are simulated until a live account is connected.</small></div></div></div>;
}

function BillingView() {
  const [current, setCurrent] = useState<PlanId>(readPlan());
  const [showPlans, setShowPlans] = useState(false);
  const changePlan = (plan: PlanId) => { setCurrent(plan); savePlan(plan); setShowPlans(false); };
  return <div className="subview billing-view"><div className="subview-head"><div><span className="eyebrow">PLANS & BILLING</span><h2>Room to grow into.</h2><p>Your plan, usage and paid add-ons — in one place.</p></div><Pill tone="green"><span className="status-dot" /> Active</Pill></div><div className="billing-layout"><div className="panel current-plan-card"><div className="current-plan-top"><div><small className="eyebrow">CURRENT PLAN</small><h3>{current}</h3><p>{plans.find(p => p.id === current)?.description}</p></div><div className="plan-price">{plans.find(p => p.id === current)?.price}<small>/ month</small></div></div><div className="plan-progress"><div><span>Product limit</span><strong>{current === "FREE" ? "12 / 15" : current === "GROWTH" ? "86 / 250" : "86 / ∞"}</strong></div><div className="usage-bar"><i style={{ width: current === "FREE" ? "80%" : current === "GROWTH" ? "34%" : "14%" }} /></div></div><div className="plan-features">{plans.find(p => p.id === current)?.features.map(f => <span key={f}><Check size={14} /> {f}</span>)}</div><Button variant="coral" onClick={() => setShowPlans(!showPlans)}>{showPlans ? "Close plan selector" : "Change plan"} <ChevronDown size={15} /></Button></div><div className="panel invoice-panel"><div className="panel-heading"><div><small className="eyebrow">BILLING HISTORY</small><h3>Recent invoices</h3></div><button className="text-btn">See all <ArrowUpRight size={13} /></button></div>{["Dec 01, 2026", "Nov 01, 2026", "Oct 01, 2026"].map((date, i) => <div className="invoice-row" key={date}><div className="invoice-icon"><ReceiptText size={15} /></div><div><strong>{current} plan</strong><span>{date}</span></div><strong>{plans.find(p => p.id === current)?.price}</strong><Pill tone="green">Paid</Pill><button><ExternalLink size={14} /></button></div>)}</div></div>{showPlans && <div className="plan-selector">{plans.map(plan => <button key={plan.id} className={plan.id === current ? "selected" : ""} onClick={() => changePlan(plan.id)}><div><span>{plan.id}</span><strong>{plan.price}<small>/mo</small></strong></div><p>{plan.description}</p>{plan.id === current ? <Pill tone="green">Current plan</Pill> : <ChevronRight size={16} />}</button>)}</div>}</div>;
}

function IndustryToolsView() {
  const industry = getIndustry(readIndustry());
  const [activeModule, setActiveModule] = useState(industry.modules[0]);
  const moduleCopy: Record<string, { eyebrow: string; title: string; text: string; rows: string[] }> = {
    Appointments: { eyebrow: "SERVICE OPERATIONS", title: "Keep the calendar moving.", text: "Manage availability, service durations and reminders without losing the customer context.", rows: ["Today · 9 bookings", "2 staff members available", "3 reminders to send"] },
    Menu: { eyebrow: "FOOD OPERATIONS", title: "A menu that works as hard as the kitchen.", text: "Organise menus, options, opening hours and pickup or delivery orders in one view.", rows: ["Lunch menu · 18 items", "4 pickup orders today", "2 table enquiries"] },
    "Property listings": { eyebrow: "PROPERTY OPERATIONS", title: "Turn enquiries into viewings.", text: "Keep listings, specifications, agents and viewing appointments connected to every lead.", rows: ["14 active listings", "5 viewing requests", "3 agents online"] },
    Rooms: { eyebrow: "HOSPITALITY OPERATIONS", title: "Know what is available tonight.", text: "Manage rooms, availability, reservations and guest requests from the same operating layer.", rows: ["18 rooms available", "6 reservations today", "2 guest requests"] },
    Projects: { eyebrow: "PROJECT OPERATIONS", title: "Make every brief feel organised.", text: "Track client enquiries, quotes, project stages and delivery without losing the creative thread.", rows: ["8 active projects", "4 enquiries to qualify", "2 quotes awaiting approval"] },
  };
  const copy = moduleCopy[activeModule] || { eyebrow: "BUSINESS OPERATIONS", title: `A control room for ${industry.name.toLowerCase()}.`, text: "Industry-aware modules keep the workflows that matter visible, without forcing every business into the same dashboard.", rows: [`${industry.modules.length} active modules`, "12 records need attention", "2 team members online"] };
  return <div className="subview industry-tools-view"><div className="subview-head"><div><span className="eyebrow">{industry.group.toUpperCase()} / {industry.name.toUpperCase()}</span><h2>{copy.title}</h2><p>{copy.text}</p></div><Pill tone="green"><span className="status-dot" /> Industry mode active</Pill></div><div className="industry-tools-grid"><div className="panel industry-module-list"><div className="panel-heading"><div><small className="eyebrow">YOUR MODULES</small><h3>Built for {industry.name.toLowerCase()}</h3></div><Settings2 size={15} /></div>{industry.modules.map(module => <button key={module} className={module === activeModule ? "active" : ""} onClick={() => setActiveModule(module)}><span className="module-icon"><Sparkles size={13} /></span><span>{module}</span><ChevronRight size={14} /></button>)}<div className="module-note"><LockKeyhole size={13} /> Switch industries without losing your products, customers or records.</div></div><div className="panel industry-module-stage"><div className="industry-stage-art"><div className="stage-orbit orbit-one" /><div className="stage-orbit orbit-two" /><Sparkles size={26} /></div><span className="eyebrow">{copy.eyebrow}</span><h3>{copy.title}</h3><p>{copy.text}</p><div className="industry-rows">{copy.rows.map(row => <div key={row}><Check size={13} /><span>{row}</span><ArrowUpRight size={13} /></div>)}</div><Button variant="coral"><Plus size={14} /> Create {activeModule.toLowerCase().replace(" and ", " ")}</Button></div><div className="panel industry-profile"><small className="eyebrow">BUSINESS PROFILE</small><div className="industry-profile-mark">{industry.name.slice(0, 1)}</div><h3>{industry.name}</h3><p>{industry.subcategories.slice(0, 3).join(" · ")}</p><Button variant="secondary"><Settings2 size={14} /> Edit business type</Button><div className="industry-profile-foot"><span>Website template</span><strong>{industryTemplates.find(template => template.industryId === industry.id)?.name || "Your starting point"}</strong></div></div></div></div>;
}

function WebsiteLauncher() {
  const { business } = useActiveBusiness();
  const [previewSlug, setPreviewSlug] = useState("");
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">WEBSITE STUDIO</span><h2>Your website, under your control.</h2><p>Build pages, edit sections, manage design, SEO and domains, then publish when it is ready.</p></div><Link href="/merchant/website" className="btn btn-coral">Open website studio <ArrowUpRight size={15} /></Link></div><div className="builder-launcher"><div className="panel"><div className="panel-heading"><div><small className="eyebrow">MULTI-PAGE BUILDER</small><h3>Everything a real website needs</h3></div><Palette size={17} /></div><ul className="launcher-list"><li><Check size={14} /> Live desktop, tablet and 390 × 844 mobile editing</li><li><Check size={14} /> Pages, navigation, sections, undo and redo</li><li><Check size={14} /> Section library for services, menus, listings, FAQs and more</li><li><Check size={14} /> Global colours, typography, spacing, header and footer</li><li><Check size={14} /> SEO, preview links, revisions and custom domains</li><li><Check size={14} /> AI proposals you review before applying</li></ul><Link href="/merchant/website" className="btn btn-dark">Start editing <ArrowUpRight size={14} /></Link></div><div className="panel"><div className="panel-heading"><div><small className="eyebrow">PUBLIC PREVIEW</small><h3>Open your published site</h3></div><Globe2 size={17} /></div><p className="launcher-note">Your published website is the customer-facing version. Draft edits stay private until you publish.</p><label>Business website slug<div className="input-with-suffix"><input value={previewSlug || business?.slug || ""} onChange={event => setPreviewSlug(event.target.value)} placeholder="your-business" /><span>.naijashop.store</span></div></label><Link href={business?.slug ? `/store/${business.slug}` : "/merchant"} className="btn btn-secondary">Open storefront <ExternalLink size={14} /></Link></div></div></div>;
}

function MerchantWorkspace() {
  const [active, setActive] = useState("Overview");
  const [mobileRail, setMobileRail] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [inviteHandled, setInviteHandled] = useState(false);
  const inviteToken = new URLSearchParams(window.location.search).get("invite");
  const utils = trpc.useUtils();
  const acceptInvite = trpc.team.accept.useMutation({
    onSuccess: async () => {
      await utils.businesses.list.invalidate();
      window.history.replaceState(null, "", "/merchant");
      setActive("Team");
    },
  });
  useEffect(() => {
    if (inviteToken && !inviteHandled) {
      setInviteHandled(true);
      acceptInvite.mutate({ token: inviteToken });
    }
  }, [inviteToken, inviteHandled]);
  const views: Record<string, React.ReactNode> = { "Industry tools": <IndustryToolsView />, Overview: <OverviewView onChange={setActive} />, Storefront: <WebsiteLauncher />, Products: <ProductsView />, Orders: <OrdersView />, Customers: <CustomersView />, Analytics: <AnalyticsView />, WhatsApp: <WhatsAppView />, "AI assistant": <AssistantView />, Team: <TeamView />, Billing: <BillingView />, Settings: <SettingsView />, Account: <AccountView /> };
  return <div className="workspace-shell"><div id="merchant-navigation" className={`rail-wrap ${mobileRail ? "mobile-open" : ""}`}><WorkspaceRail active={active} collapsed={railCollapsed} onChange={name => { setActive(name); setMobileRail(false); }} onToggleCollapsed={() => { if (mobileRail) { setMobileRail(false); return; } setRailCollapsed(value => !value); }} /></div>{mobileRail && <button className="rail-scrim" onClick={() => setMobileRail(false)} aria-label="Close workspace navigation" /> }<div className="workspace-main"><WorkspaceTopbar title={active} mobileOpen={mobileRail} onMobileMenu={() => setMobileRail(value => !value)} /><main className="workspace-content">{views[active]}</main><nav className="mobile-shortcuts" aria-label="Quick workspace navigation"><button className={active === "Overview" ? "active" : ""} onClick={() => setActive("Overview")}><LayoutDashboard size={15} />Home</button><button className={active === "Orders" ? "active" : ""} onClick={() => setActive("Orders")}><ReceiptText size={15} />Orders</button><button className={active === "Storefront" ? "active" : ""} onClick={() => setActive("Storefront")}><Store size={15} />Store</button><button className={active === "AI assistant" ? "active" : ""} onClick={() => setActive("AI assistant")}><Bot size={15} />AI</button><button onClick={() => setMobileRail(true)}><MoreHorizontal size={15} />More</button></nav></div></div>;
}

function CustomersView() {
  const customers = [{ name: "Adaeze Okafor", email: "adaeze@hey.com", orders: 4, spent: "₦284,500", tag: "Repeat buyer", avatar: "AO" }, { name: "Femi Adebayo", email: "femi@studio.ng", orders: 2, spent: "₦96,000", tag: "WhatsApp", avatar: "FA" }, { name: "Tomiwa Bello", email: "tomiwa@bello.co", orders: 7, spent: "₦412,700", tag: "VIP", avatar: "TB" }, { name: "Chioma Nwosu", email: "chioma@gmail.com", orders: 1, spent: "₦9,500", tag: "New", avatar: "CN" }];
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">RELATIONSHIPS</span><h2>Customers</h2><p>See who is coming back — and who needs a nudge.</p></div><Button variant="secondary"><Plus size={15} /> Add customer</Button></div><div className="subview-stats"><div><span>Total customers</span><strong>864</strong></div><div><span>Repeat rate</span><strong className="green-text">42.8%</strong></div><div><span>Avg. lifetime value</span><strong>₦82,400</strong></div><div><span>New this month</span><strong>126</strong></div></div><div className="panel customer-table"><div className="customer-row table-head"><span>CUSTOMER</span><span>ORDERS</span><span>SPENT</span><span>SEGMENT</span><span /></div>{customers.map(customer => <div className="customer-row" key={customer.email}><div className="customer-cell"><div className="customer-initials">{customer.avatar}</div><div><strong>{customer.name}</strong><span>{customer.email}</span></div></div><span>{customer.orders}</span><strong>{customer.spent}</strong><Pill tone={customer.tag === "VIP" ? "coral" : customer.tag === "Repeat buyer" ? "green" : "neutral"}>{customer.tag}</Pill><button className="row-more"><MoreHorizontal size={16} /></button></div>)}</div></div>;
}

function AnalyticsView() {
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">SIGNALS</span><h2>Analytics that help you act.</h2><p>Actual recorded revenue stays separate from estimates.</p></div><button className="select-btn">01 Dec — 31 Dec 2026 <ChevronDown size={14} /></button></div><div className="metrics-grid analytics-metrics"><MetricCard label="Recorded revenue" value="₦1.18m" change="18.4%" tone="coral" /><MetricCard label="Est. gross profit" value="₦432k" note="36.6% margin" /><MetricCard label="Products sold" value="326" change="24.6%" tone="green" /><MetricCard label="Repeat purchase rate" value="42.8%" change="5.2%" /></div><div className="analytics-grid"><SalesChart /><div className="panel bestsellers"><div className="panel-heading"><div><small className="eyebrow">PRODUCT MOMENTUM</small><h3>Best sellers</h3></div><BarChart3 size={16} /></div>{demoProducts.map((product, i) => <div className="best-row" key={product.id}><span className="rank">0{i + 1}</span><div className="best-image"><img src={product.image} alt="" /></div><div><strong>{product.name}</strong><span>{[34, 21, 16, 9][i]} units sold</span></div><strong>{formatNaira(product.price * [34, 21, 16, 9][i])}</strong></div>)}</div></div></div>;
}

function AccountView() {
 const me=trpc.auth.me.useQuery(undefined,{retry:false}); const utils=trpc.useUtils();
 const logoutAll=trpc.auth.logoutAll.useMutation({onSuccess:()=>window.location.assign("/login")});
 const [password,setPassword]=useState(""); const [secret,setSecret]=useState(""); const [code,setCode]=useState(""); const [recoveryCodes,setRecoveryCodes]=useState<string[]>([]); const [notice,setNotice]=useState(""); const [busy,setBusy]=useState(false); const [newEmail,setNewEmail]=useState(""); const [emailPassword,setEmailPassword]=useState(""); const [emailNotice,setEmailNotice]=useState(""); const [emailBusy,setEmailBusy]=useState(false);
 const startSetup=async()=>{setBusy(true);setNotice("");try{const response=await fetch("/api/auth/mfa/setup",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({password})});const result=await response.json() as {secret?:string;error?:string};if(!response.ok||!result.secret)throw new Error(result.error||"Could not start authenticator setup.");setSecret(result.secret);setNotice("Authenticator setup started.");}catch(error){setNotice(error instanceof Error?error.message:"Could not start authenticator setup.");}finally{setBusy(false);}};
 const requestEmailChange=async()=>{setEmailBusy(true);setEmailNotice("");try{const response=await fetch("/api/auth/email-change/request",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:newEmail,password:emailPassword})});const result=await response.json() as {message?:string;error?:string};if(!response.ok)throw new Error(result.error||"Could not request an email change.");setEmailNotice(result.message||"A confirmation link has been sent to your new email address.");}catch(error){setEmailNotice(error instanceof Error?error.message:"Could not request an email change.");}finally{setEmailBusy(false);}};
 const enableMfa=async()=>{setBusy(true);setNotice("");try{const response=await fetch("/api/auth/mfa/enable",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code})});const result=await response.json() as {recoveryCodes?:string[];error?:string};if(!response.ok||!result.recoveryCodes)throw new Error(result.error||"Could not enable multi-factor authentication.");setRecoveryCodes(result.recoveryCodes);setSecret("");setCode("");setPassword("");setNotice("Multi-factor authentication is enabled.");await utils.auth.me.invalidate();}catch(error){setNotice(error instanceof Error?error.message:"Could not enable multi-factor authentication.");}finally{setBusy(false);}};
 return <div className="subview"><div className="subview-head"><div><span className="eyebrow">PERSONAL SECURITY</span><h2>Account protection.</h2><p>Manage sign-in security for your NaijaShop account.</p></div><Pill tone={me.data?.mfaEnabled||recoveryCodes.length?"green":"neutral"}>{me.data?.mfaEnabled||recoveryCodes.length?"MFA ENABLED":"MFA NOT ENABLED"}</Pill></div><div className="settings-grid">
 <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">AUTHENTICATOR APP</small><h3>Multi-factor authentication</h3></div><ShieldCheck size={17}/></div><p>Use an authenticator app to add a second check when signing in. Keep recovery codes somewhere private.</p>
 {!me.isLoading && me.data?.mfaEnabled === false && !recoveryCodes.length && <><label>Current password to enable MFA<input aria-label="Current password to enable MFA" type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><Button variant="coral" onClick={startSetup} disabled={!password||busy}>Set up authenticator</Button></>}
 {secret&&<div className="mfa-setup"><strong>Add this key manually in your authenticator app: <code>{secret}</code></strong><label>6-digit authenticator code<input aria-label="6-digit authenticator code" inputMode="numeric" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,"").slice(0,6))}/></label><Button variant="coral" onClick={enableMfa} disabled={code.length!==6||busy}>Confirm and enable MFA</Button></div>}
 {recoveryCodes.length>0&&<div className="mfa-recovery"><h3>Save these recovery codes now</h3><p>Each code can be used once if you lose access to your authenticator.</p><div className="recovery-code-grid">{recoveryCodes.map(item=><code key={item}>{item}</code>)}</div></div>}
 {notice&&<p role="status">{notice}</p>}</div>
 <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">ACCOUNT EMAIL</small><h3>Change your sign-in email</h3></div><LockKeyhole size={17}/></div><label>New email address<input aria-label="New email address" type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)}/></label><label>Current password<input aria-label="Current password" type="password" value={emailPassword} onChange={e=>setEmailPassword(e.target.value)}/></label><Button variant="secondary" onClick={requestEmailChange} disabled={!newEmail.includes("@")||!emailPassword||emailBusy}>Send verification link</Button>{emailNotice&&<p role="status">{emailNotice}</p>}</div> <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">ACTIVE SESSIONS</small><h3>Sign-in control</h3></div><LockKeyhole size={17}/></div><p>Sign out every active session if you suspect someone else has access to your account.</p><Button variant="secondary" onClick={()=>{if(window.confirm("Sign out of all devices?"))logoutAll.mutate();}} disabled={logoutAll.isPending}>Sign out of all devices</Button></div>
 </div></div>;
}
function TeamView() {
 const businesses=trpc.businesses.list.useQuery(); const [businessId,setBusinessId]=useState<number|undefined>(); const [email,setEmail]=useState(""); const [role,setRole]=useState<"manager"|"staff"|"viewer">("staff"); const [notice,setNotice]=useState(""); const utils=trpc.useUtils();
 useEffect(()=>{if(businessId===undefined&&businesses.data?.length)setBusinessId(businesses.data[0].id);},[businesses.data,businessId]);
 const members=trpc.team.list.useQuery({businessId:businessId!},{enabled:!!businessId});
 const invite=trpc.team.invite.useMutation({onSuccess:async()=>{setNotice("Invitation sent");setEmail("");await utils.team.list.invalidate();},onError:error=>setNotice(error.message)});
 return <div className="subview"><div className="subview-head"><div><span className="eyebrow">PEOPLE / ACCESS</span><h2>Bring your team into the business.</h2><p>Invite people with the level of access their work requires.</p></div></div><div className="settings-grid">
 <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">WORKSPACE ACCESS</small><h3>Invite a teammate</h3></div><Users size={17}/></div>
 <label>Business workspace<select aria-label="Business workspace" value={businessId??""} onChange={e=>setBusinessId(Number(e.target.value))}>{(businesses.data||[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
 <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <label>Role<select value={role} onChange={e=>setRole(e.target.value as typeof role)}><option value="staff">Staff</option><option value="manager">Manager</option><option value="viewer">Viewer</option></select></label>
 <Button variant="coral" onClick={()=>businessId&&invite.mutate({businessId,email,role})} disabled={!businessId||!email.includes("@")||invite.isPending}>Send invitation</Button>{notice&&<p role="status">{notice}</p>}</div>
 <div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">TEAM ROSTER</small><h3>People with access</h3></div><Users size={17}/></div>{members.data?.members.map(member=><div className="toggle-row" key={member.id}><span><strong>{member.name||member.email}</strong><small>{member.email}</small></span><Pill>{member.role}</Pill></div>)}{members.data?.invitations.map(item=><div className="toggle-row" key={item.id}><span>{item.invitedEmail}</span><Pill tone="blue">Pending</Pill></div>)}</div>
 </div></div>;
}

function SettingsView() {
  const profile = readBusinessProfile();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [description, setDescription] = useState("Thoughtfully made footwear for full days and the in-between.");
  const [saved, setSaved] = useState(false);
  const dirty = name !== profile.name || email !== profile.email || description !== "Thoughtfully made footwear for full days and the in-between.";
  const save = () => { if (!name.trim() || !email.includes("@")) return; saveBusinessProfile({ ...profile, name: name.trim(), email: email.trim() }); setSaved(true); window.setTimeout(() => setSaved(false), 2200); };
  return <div className="subview"><div className="subview-head"><div><span className="eyebrow">CONTROL ROOM / PREVIEW SETTINGS</span><h2>Settings</h2><p>Keep your store identity and operating rules close at hand.</p></div><div className="subview-actions">{saved && <Pill tone="green"><Check size={12} /> Changes saved</Pill>}<Button variant="coral" onClick={save} disabled={!dirty}><Check size={15} /> {dirty ? "Save changes" : "Saved"}</Button></div></div><div className="settings-grid"><div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">STORE IDENTITY</small><h3>How customers see you</h3></div><Palette size={16} /></div><label>Business name<input value={name} onChange={event => setName(event.target.value)} /></label><label>Store subdomain<div className="input-with-suffix"><input defaultValue="solemate" /><span>.naijashop.store</span></div></label><label>Business email<input type="email" value={email} onChange={event => setEmail(event.target.value)} /></label><label>Business description<textarea value={description} onChange={event => setDescription(event.target.value)} /></label></div><div className="panel settings-card"><div className="panel-heading"><div><small className="eyebrow">OPERATING RULES</small><h3>Your policies</h3></div><FileText size={16} /></div><label>Delivery zones<select defaultValue="lagos"><option value="lagos">Lagos · ₦2,500</option><option value="nationwide">Nationwide · Needs setup</option></select></label><label>Return window<select defaultValue="7"><option value="7">7 days after delivery</option><option value="14">14 days after delivery</option></select></label><label>Payment methods<div className="toggle-row"><span>Paystack</span><Pill tone="coral">SIMULATED</Pill></div><div className="toggle-row"><span>Official WhatsApp Cloud API</span><Pill tone="neutral">NEEDS SETUP</Pill></div><div className="toggle-row"><span>Cloudflare R2 media</span><Pill tone="neutral">NEEDS SETUP</Pill></div></label></div></div></div>;
}

function Storefront() {
  const [currentPath, setLocation] = useLocation();
  const slug = currentPath.split("?")[0].split("/")[2] || "solemate";
  const publishedStore = trpc.storefront.get.useQuery({ slug }, { retry: false });
  const publishedTemplateId = publishedStore.data?.settings.templateId || "";
  const publishedSnapshot = publishedStore.data?.settings.templateSnapshot as MarketplaceTemplate | undefined;
  const publishedTemplate = trpc.templates.getPublished.useQuery({ id: publishedTemplateId }, { enabled: !!publishedTemplateId && !publishedSnapshot, retry: false });
  const [cart, setCart] = useState<Product[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordered, setOrdered] = useState(false);
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  const checkout = () => { addDemoOrder("New storefront customer", cart[0] || demoProducts[0]); setOrdered(true); setCart([]); };
  if (publishedStore.isLoading) return <div className="storefront-loading">Loading storefront…</div>;
  if (publishedTemplateId && !publishedSnapshot && publishedTemplate.isLoading) return <div className="storefront-loading">Loading selected design…</div>;
  const publishedDesign = (publishedSnapshot || publishedTemplate.data) as MarketplaceTemplate | undefined;
  if (publishedStore.data && publishedDesign) { const settings = publishedStore.data.settings; return <TemplateSiteRenderer template={publishedDesign} subcategories={publishedDesign.industrySubcategories} device="desktop" live business={publishedStore.data.business} products={publishedStore.data.products} sections={settings.sections} hiddenSections={settings.hiddenSections} heroTitle={settings.heroTitle} heroSubtitle={settings.heroSubtitle} ctaLabel={settings.ctaLabel} primaryColor={settings.primaryColor} accentColor={settings.accentColor} fontFamily={settings.fontFamily} heroLayout={settings.heroLayout} showAnnouncement={settings.showAnnouncement} />; }
  return <div className="storefront-page"><div className="storefront-topline"><span>Free Lagos delivery on orders over ₦100,000</span><span>Demo storefront · Simulated checkout</span></div><header className="storefront-nav"><button className="store-brand" onClick={() => setLocation("/store/solemate")}><span>SOLE</span>MATE <small>STUDIO</small></button><nav><a>New arrivals</a><a>Footwear</a><a>Journal</a><a>About</a></nav><div className="store-nav-actions"><Search size={17} /><button onClick={() => setCheckoutOpen(true)} className="cart-btn"><ShoppingBag size={17} /> <span>{cart.length}</span></button><button className="store-menu"><Menu size={18} /></button></div></header><main><section className="storefront-hero"><div className="storefront-hero-copy"><small>THE EVERYDAY EDIT / 2026</small><h1>Move like<br /><em>you mean it.</em></h1><p>Thoughtfully made footwear for full days, long nights and everything in between.</p><Button variant="dark" onClick={() => document.getElementById("store-products")?.scrollIntoView({ behavior: "smooth" })}>Shop the edit <ArrowUpRight size={16} /></Button><div className="hero-detail"><span><ShieldCheck size={14} /> Made to move</span><span><Zap size={14} /> Lagos dispatch</span></div></div><div className="storefront-hero-art"><div className="hero-art-label"><span>01</span><small>THE ATLAS<br />RUNNER</small></div><img src="/assets/solemate-sneaker.webp" alt="Atlas Runner shoe" /><div className="hero-art-circle">EST.<br /><strong>2019</strong></div></div></section><section id="store-products" className="store-products"><div className="store-section-head"><div><small>CURATED FOR THE EVERYDAY</small><h2>Find your next pair.</h2></div><a>View all footwear <ArrowUpRight size={14} /></a></div><div className="store-product-grid">{demoProducts.map(product => <article className="store-product-card" key={product.id}><button className="store-product-image" style={{ background: product.accent }} onClick={() => setCart([...cart, product])}><img src={product.image} alt={product.name} /><span className="quick-add">Add to bag <Plus size={14} /></span></button><div className="store-product-copy"><div><small>{product.category}</small><h3>{product.name}</h3></div><strong>{formatNaira(product.price)}</strong></div><span className="store-stock">{product.stock < 10 ? "Few left" : "In stock"}</span></article>)}</div></section><section className="store-story"><div><small>WHY SOLEMATE</small><h2>Less noise.<br /><em>More movement.</em></h2><p>We make the pairs you reach for without thinking — considered silhouettes, honest materials and a little more joy in every step.</p><a>Read our story <ArrowUpRight size={14} /></a></div><div className="story-image"><img src="/assets/loom-editorial.jpg" alt="SoleMate editorial" /></div></section></main><footer className="store-footer"><strong>SOLE<span>MATE</span></strong><span>Thoughtfully made in Lagos.</span><span>Instagram · WhatsApp · hello@solemate.demo</span></footer>{checkoutOpen && <div className="checkout-overlay" onClick={() => setCheckoutOpen(false)}><div className="checkout-drawer" onClick={e => e.stopPropagation()}><button className="drawer-close" onClick={() => setCheckoutOpen(false)}><X size={17} /></button>{ordered ? <div className="order-success"><div className="success-mark"><Check size={24} /></div><small>DEMO ORDER CREATED</small><h2>You're all set.</h2><p>Your order is saved to the SoleMate merchant workspace as a simulated storefront purchase.</p><strong>Order NS-{1050 + readOrders().length - 1}</strong><Button variant="coral" onClick={() => setLocation("/merchant")}>View in merchant workspace <ArrowUpRight size={15} /></Button></div> : <><small className="eyebrow">YOUR BAG</small><h2>{cart.length ? `${cart.length} item${cart.length > 1 ? "s" : ""}` : "Your bag is empty"}</h2>{cart.length ? <><div className="cart-lines">{cart.map((item, i) => <div className="cart-line" key={`${item.id}-${i}`}><div className="cart-thumb"><img src={item.image} alt="" /></div><div><strong>{item.name}</strong><span>Size 41 · Onyx</span></div><strong>{formatNaira(item.price)}</strong></div>)}</div><div className="cart-total"><span>Total</span><strong>{formatNaira(total)}</strong></div><Button variant="dark" onClick={checkout} className="full-btn">Test checkout <ArrowUpRight size={16} /></Button><small className="simulation-note"><CreditCard size={12} /> Simulated payment · no real charge</small></> : <div className="empty-bag"><ShoppingBag size={28} /><p>Pick a pair from the collection to get started.</p><Button variant="secondary" onClick={() => setCheckoutOpen(false)}>Continue shopping</Button></div>}</>}</div></div>}</div>;
}

function IndustryPicker({ onChange, preferredIndustryId }: { onChange?: (industry: ReturnType<typeof getIndustry>, businessType: string) => void; preferredIndustryId?: string }) {
  const directoryQuery = trpc.industryDirectory.list.useQuery(undefined, { staleTime: 5 * 60 * 1000, retry: 1 });
  const availableIndustries = (directoryQuery.data?.length ? directoryQuery.data : industries) as typeof industries;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(getIndustry(readIndustry()));
  const [businessType, setBusinessType] = useState(readBusinessProfile().businessType || getIndustry(readIndustry()).subcategories[0]);
  useEffect(() => {
    const requestedId = preferredIndustryId || readIndustry();
    const current = availableIndustries.find(item => item.id === requestedId) || availableIndustries.find(item => item.id === selected.id) || availableIndustries[0];
    if (!current) return;
    // The picker first renders from the bundled industry list and switches to the live
    // directory. The live record can share an id with the bundled one but carry different
    // business types, so reconcile the whole record instead of comparing ids only.
    const typeIsValid = current.subcategories.includes(businessType);
    const changed = current.id !== selected.id
      || !typeIsValid
      || current.subcategories.join("|") !== selected.subcategories.join("|");
    if (!changed) return;
    const nextType = typeIsValid ? businessType : (current.subcategories[0] || "General");
    setSelected(current);
    setBusinessType(nextType);
    onChange?.(current, nextType);
  }, [directoryQuery.data, preferredIndustryId, businessType, selected]);
  const grouped = availableIndustries.reduce<Record<string, typeof industries>>((acc, industry) => { (acc[industry.group] ||= []).push(industry); return acc; }, {});
  const matches = availableIndustries.filter(industry => `${industry.name} ${industry.subcategories.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const choose = (industry: typeof industries[number]) => { const nextType = industry.subcategories[0] || "General"; setSelected(industry); setBusinessType(nextType); saveIndustry(industry.id); setQuery(""); setOpen(false); onChange?.(industry, nextType); };
  return <div className="industry-picker"><label>Business category</label><div className="industry-dropdown"><button type="button" className="industry-trigger" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="industry-options"><span><strong>{selected.name}</strong><small>{businessType} · {selected.group}</small></span><ChevronDown size={16} /></button>{open && <div className="industry-dropdown-menu" id="industry-options"><div className="industry-dropdown-search"><Search size={14} /><input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search industries and business types" /></div><div className="industry-dropdown-scroll">{query ? matches.map(industry => <button type="button" className="industry-option" key={industry.id} onClick={() => choose(industry)}><span><strong>{industry.name}</strong><small>{industry.subcategories.join(" · ")}</small></span><ChevronRight size={14} /></button>) : Object.entries(grouped).map(([groupName, entries]) => <div className="industry-group" key={groupName}><small>{groupName}</small>{entries.map(industry => <button type="button" className={`industry-option ${selected.id === industry.id ? "selected" : ""}`} key={industry.id} onClick={() => choose(industry)}><span><strong>{industry.name}</strong><small>{industry.subcategories.slice(0, 4).join(" · ")}</small></span>{selected.id === industry.id ? <Check size={14} /> : <ChevronRight size={14} />}</button>)}</div>)}{matches.length === 0 && <span className="industry-empty">No exact match yet — choose Other business or keep searching.</span>}</div><div className="industry-dropdown-foot">{availableIndustries.length} categories · {availableIndustries.reduce((count, item) => count + item.subcategories.length, 0)} business types{directoryQuery.isLoading ? " · Loading directory…" : directoryQuery.isError ? " · Showing saved categories" : ""}</div></div>}</div><label>Specific business type<select value={businessType} onChange={event => { setBusinessType(event.target.value); onChange?.(selected, event.target.value); }}>{selected.subcategories.map(item => <option key={item}>{item}</option>)}</select></label></div>;
}

function Onboarding() {
  const [, setLocation] = useLocation();
  const draftQuery = trpc.onboarding.getDraft.useQuery();
  const currentUserQuery = trpc.auth.me.useQuery();
  const saveDraft = trpc.onboarding.saveDraft.useMutation();
  const clearDraft = trpc.onboarding.clearDraft.useMutation();
  const applyChosenTemplate = trpc.templates.select.useMutation();
  const createWorkspace = trpc.onboarding.submit.useMutation({
    onSuccess: result => {
      clearDraft.mutate();
      if (result.business) setActiveBusinessId(result.business.id);
      const chosenTemplateId = localStorage.getItem("naijashop-selected-template");
      if (result.mode === "self_service" && chosenTemplateId) {
        applyChosenTemplate.mutate({ businessId: result.business.id, templateId: chosenTemplateId }, {
          onSuccess: () => { localStorage.removeItem("naijashop-selected-template"); setSubmitted(true); },
          onError: error => { setError(`Workspace created, but your selected template could not be applied: ${error.message}`); setSubmitted(true); },
        });
      } else { if (result.mode === "assisted") localStorage.removeItem("naijashop-selected-template"); setSubmitted(true); }
    },
    onError: error => setError(error.message),
  });
  const [setupMode, setSetupMode] = useState<"self_service" | "assisted">("self_service");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [description, setDescription] = useState("");
  const [industry, setIndustry] = useState(getIndustry(readIndustry()));
  const [businessType, setBusinessType] = useState(industry.subcategories[0]);
  const [error, setError] = useState("");
  const [restored, setRestored] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!email && currentUserQuery.data?.email) setEmail(currentUserQuery.data.email);
  }, [currentUserQuery.data?.email, email]);

  useEffect(() => {
    const draft = draftQuery.data;
    if (!draft || restored) return;
    setBusinessName(draft.businessName || "");
    setEmail(draft.contactEmail || "");
    setPhone(draft.phone || "");
    setAddress(draft.address || "");
    setCity(draft.city || "");
    setState(draft.state || "");
    setDescription(draft.description || "");
    setSetupMode(draft.setupMode === "assisted" ? "assisted" : "self_service");
    if (draft.industryId) saveIndustry(draft.industryId);
    if (draft.businessType) setBusinessType(draft.businessType);
    setRestored(true);
  }, [draftQuery.data, restored]);

  const persistDraft = () => {
    if (!businessName.trim() && !email.trim() && !phone.trim() && !address.trim() && !city.trim() && !state.trim()) return;
    saveDraft.mutate({
      businessName: businessName.trim(),
      industryId: industry.id,
      businessType: resolvedBusinessType,
      contactEmail: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      description: description.trim(),
      setupMode,
    });
  };

  const resolvedBusinessType = industry.subcategories.includes(businessType) ? businessType : (industry.subcategories[0] ?? "");

  const trpcUtils = trpc.useUtils();

  // The bundled industry list and the live directory can disagree on business types.
  // Resolve the final pair against the directory so a workspace is never created with
  // a type the server rejects.
  const submit = async () => {
    setError("");
    if (businessName.trim().length < 2) { setError("Enter your business name."); return; }
    if (!email.includes("@")) { setError("Enter a valid business email address."); return; }
    const directory = await trpcUtils.industryDirectory.list.fetch().catch(() => null);
    const live = directory?.find(item => item.id === industry.id);
    const businessTypeForSubmit = live
      ? (live.subcategories.includes(resolvedBusinessType) ? resolvedBusinessType : (live.subcategories[0] ?? ""))
      : resolvedBusinessType;
    createWorkspace.mutate({
      businessName: businessName.trim(),
      industryId: live?.id ?? industry.id,
      businessType: businessTypeForSubmit,
      contactEmail: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      description: description.trim(),
      setupMode,
    });
  };

  if (submitted) return <div className="onboarding-page"><header className="onboarding-nav"><Brand /><span><LockKeyhole size={13} /> Workspace created</span></header><main className="onboarding-main"><div className="onboarding-success"><div className="success-mark"><Check size={26} /></div><span className="eyebrow">BUSINESS PROFILE HAS BEEN SAVED</span><h1>Your workspace<br /><em>is ready.</em></h1><p>{setupMode === "assisted" ? "Your assisted setup request has been received. Our team will review the details and contact you." : `${businessName} has been created as a ${resolvedBusinessType} business. You can now manage your store and continue setting it up.`}</p>{error && <div className="form-error"><CircleHelp size={14} /> {error}</div>}<Button variant="coral" onClick={() => setLocation("/merchant")}>{setupMode === "assisted" ? "Open my account" : "Open my workspace"} <ArrowUpRight size={16} /></Button></div></main></div>;

  return <div className="onboarding-page"><header className="onboarding-nav"><Brand /><span><LockKeyhole size={13} /> Secure setup · takes 4 minutes</span></header><main className="onboarding-main"><div className="onboarding-intro"><span className="eyebrow">LET’S GET YOU MOVING</span><h1>Set up your<br /><em>business workspace.</em></h1><p>Tell us a little about your business. You can add the rest as you go.</p></div><div className="path-grid"><button className={`path-card ${setupMode === "self_service" ? "selected" : ""}`} onClick={() => setSetupMode("self_service")}><div className="path-card-icon"><WandSparkles size={21} /></div><div className="path-card-top"><span>01 / SELF-SERVICE</span>{setupMode === "self_service" && <Check size={17} />}</div><h3>Build it yourself</h3><p>Choose a template, add your products and publish a store you’re proud of.</p><span className="path-time"><Clock3 size={14} /> Go live today</span></button><button className={`path-card ${setupMode === "assisted" ? "selected" : ""}`} onClick={() => setSetupMode("assisted")}><div className="path-card-icon assisted"><Headphones size={21} /></div><div className="path-card-top"><span>02 / ASSISTED SETUP</span>{setupMode === "assisted" && <Check size={17} />}</div><h3>Build it with us</h3><p>Our team configures your store, uploads your catalogue and prepares your launch.</p><span className="path-time"><WalletCards size={14} /> From ₦75,000</span></button></div><div className="onboarding-form"><div className="form-line"><label>What should we call your business?<input value={businessName} onChange={event => setBusinessName(event.target.value)} onBlur={persistDraft} placeholder="e.g. SoleMate" /></label><IndustryPicker preferredIndustryId={draftQuery.data?.industryId || readIndustry()} onChange={(nextIndustry, nextType) => { setIndustry(nextIndustry); setBusinessType(nextType); }} /></div><label>Your business email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} onBlur={persistDraft} placeholder="you@yourbusiness.ng" /></label><label>Business phone number<input value={phone} onChange={event => setPhone(event.target.value)} onBlur={persistDraft} placeholder="+234..." /></label><label>Business street address<input value={address} onChange={event => setAddress(event.target.value)} onBlur={persistDraft} placeholder="Street address" /></label><div className="form-line"><label>City<input value={city} onChange={event => setCity(event.target.value)} onBlur={persistDraft} placeholder="e.g. Ikeja" /></label><label>State<input value={state} onChange={event => setState(event.target.value)} onBlur={persistDraft} placeholder="e.g. Lagos" /></label></div><label>Tell customers about your business (optional)<textarea value={description} onChange={event => setDescription(event.target.value)} onBlur={persistDraft} rows={3} maxLength={2000} placeholder="What do you sell or provide?" /></label>{error && <div className="form-error"><CircleHelp size={14} /> {error}</div>}{createWorkspace.isPending && <div className="form-hint">Creating your workspace…</div>}<div className="form-actions"><button className="back-link" onClick={() => setLocation("/")}><ArrowDownRight size={14} /> Back to home</button><Button variant="coral" onClick={submit} disabled={createWorkspace.isPending}>{setupMode === "assisted" ? "Request assisted setup" : "Create my workspace"} <ArrowUpRight size={16} /></Button></div></div></main></div>;
}

function AdminMarketplace({ mode }: { mode: "Templates" | "Industries" }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(industryTemplates[0].id);
  const [archived, setArchived] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [newIndustry, setNewIndustry] = useState("");
  const [newIndustryGroup, setNewIndustryGroup] = useState<"Commerce" | "Food & hospitality" | "Services" | "Property & mobility" | "Creative & professional">("Commerce");
  const [subcategoryDrafts, setSubcategoryDrafts] = useState<Record<string, string>>({});
  const directoryQuery = trpc.industryDirectory.adminList.useQuery(undefined, { enabled: mode === "Industries", retry: false });
  const createIndustry = trpc.industryDirectory.create.useMutation({ onSuccess: () => { void directoryQuery.refetch(); act("Industry added to the live directory"); }, onError: error => act(error.message) });
  const updateIndustry = trpc.industryDirectory.update.useMutation({ onSuccess: () => { void directoryQuery.refetch(); act("Industry updated"); }, onError: error => act(error.message) });
  const [managedIndustries, setManagedIndustries] = useState(industries.map(industry => ({ ...industry, active: true })));
  const directoryIndustries = (directoryQuery.data?.length ? directoryQuery.data : managedIndustries) as typeof managedIndustries;
  const selected = industryTemplates.find(template => template.id === selectedId) || industryTemplates[0];
  const visibleTemplates = industryTemplates.filter(template => !archived.includes(template.id) && `${template.name} ${template.industryName}`.toLowerCase().includes(query.toLowerCase())).slice(0, 30);
  const act = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2200); };
  if (mode === "Industries") return <div className="admin-marketplace"><div className="admin-welcome"><div><span className="eyebrow">DIRECTORY CONTROL / {directoryIndustries.length} INDUSTRIES</span><h2>Shape the marketplace.</h2><p>Create, organise or deactivate industries without rebuilding the platform.</p></div>{notice && <Pill tone="green"><Check size={12} /> {notice}</Pill>}</div><div className="admin-create-row"><input value={newIndustry} onChange={event => setNewIndustry(event.target.value)} placeholder="New industry name" /><select aria-label="Industry group" value={newIndustryGroup} onChange={event => setNewIndustryGroup(event.target.value as typeof newIndustryGroup)}><option>Commerce</option><option>Food & hospitality</option><option>Services</option><option>Property & mobility</option><option>Creative & professional</option></select><Button variant="coral" disabled={!newIndustry.trim() || createIndustry.isPending} onClick={() => { const name = newIndustry.trim(); createIndustry.mutate({ name, group: newIndustryGroup, subcategories: ["General services"], modules: ["Enquiries"] }); setNewIndustry(""); }}><Plus size={14} /> Add industry</Button></div><div className="admin-directory-table panel">{directoryQuery.error && <div className="form-error">{directoryQuery.error.message} — sign in with a platform administrator account to manage the live directory.</div>}{directoryIndustries.slice(0, 100).map(industry => <div className="admin-directory-row" key={industry.id}><div><strong>{industry.name}</strong><span>{industry.group} · {industry.subcategories.slice(0, 3).join(" · ")}</span><div className="admin-industry-subcategories">{industry.subcategories.map(item => <button type="button" className="filter-btn" key={item} disabled={industry.subcategories.length <= 1} title={`Remove ${item}`} onClick={() => updateIndustry.mutate({ slug: industry.id, subcategories: industry.subcategories.filter(value => value !== item) })}>{item} ×</button>)}</div><div className="admin-industry-tools"><select aria-label={`Industry group for ${industry.name}`} value={industry.group} onChange={event => updateIndustry.mutate({ slug: industry.id, group: event.target.value as typeof newIndustryGroup })}><option>Commerce</option><option>Food & hospitality</option><option>Services</option><option>Property & mobility</option><option>Creative & professional</option></select><input aria-label={`Add business type to ${industry.name}`} value={subcategoryDrafts[industry.id] || ""} onChange={event => setSubcategoryDrafts(current => ({ ...current, [industry.id]: event.target.value }))} placeholder="Add business type" /><button className="filter-btn" disabled={(subcategoryDrafts[industry.id] || "").trim().length < 2} onClick={() => { const next = (subcategoryDrafts[industry.id] || "").trim(); if (!industry.subcategories.includes(next)) updateIndustry.mutate({ slug: industry.id, subcategories: [...industry.subcategories, next] }); setSubcategoryDrafts(current => ({ ...current, [industry.id]: "" })); }}>Add type</button><button className="filter-btn" onClick={() => { const name = window.prompt("Edit industry name", industry.name)?.trim(); if (name && name !== industry.name) updateIndustry.mutate({ slug: industry.id, name }); }}>Rename</button></div></div><Pill tone={industry.active ? "green" : "neutral"}>{industry.active ? "ACTIVE" : "DEACTIVATED"}</Pill><button className="filter-btn" onClick={() => updateIndustry.mutate({ slug: industry.id, active: !industry.active })}>{industry.active ? "Deactivate" : "Restore"}</button></div>)}</div></div>;
  return <div className="admin-marketplace"><div className="admin-welcome"><div><span className="eyebrow">TEMPLATE CONTROL / {industryTemplates.length.toLocaleString("en-NG")} RECORDS</span><h2>Manage the design system.</h2><p>Versioned template metadata, access rules and publishing states — all labelled as Preview data.</p></div><div className="subview-actions">{notice && <Pill tone="green"><Check size={12} /> {notice}</Pill>}<Button variant="coral" onClick={() => act("Template creation flow is ready for production CMS") }><Plus size={15} /> Create template</Button></div></div><div className="admin-template-layout"><div className="panel admin-template-list"><div className="search-field"><Search size={14} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search templates or industries" /></div>{visibleTemplates.map(template => <button key={template.id} className={selected.id === template.id ? "selected" : ""} onClick={() => setSelectedId(template.id)}><span><strong>{template.name}</strong><small>{template.industryName} · {template.style}</small></span><Pill tone={template.access === "Premium" ? "dark" : "neutral"}>{template.access}</Pill></button>)}<small className="admin-list-note">Showing 30 of {industryTemplates.length.toLocaleString("en-NG")} · archived {archived.length}</small></div><div className="panel admin-template-editor"><div className="panel-heading"><div><small className="eyebrow">EDITING VERSION {selected.version}</small><h3>{selected.name}</h3></div><Pill tone="green"><Check size={12} /> Published</Pill></div><label>Template name<input defaultValue={selected.name} /></label><label>Industry<select defaultValue={selected.industryId}>{industries.map(industry => <option key={industry.id} value={industry.id}>{industry.name}</option>)}</select></label><div className="admin-editor-facts"><div><span>Layout</span><strong>{selected.layoutType}</strong></div><div><span>Access</span><strong>{selected.access}</strong></div><div><span>Capabilities</span><strong>{selected.supportedFeatures.slice(0, 2).join(" · ")}</strong></div></div><p className="editor-note"><LockKeyhole size={12} /> Production CMS writes, media uploads and version migrations are represented here as a safe Preview seam.</p><div className="editor-actions"><Button variant="secondary" onClick={() => act(`Duplicated ${selected.name} as a new version`)}>Duplicate</Button><Button variant="secondary" onClick={() => { setArchived(current => current.includes(selected.id) ? current.filter(id => id !== selected.id) : [...current, selected.id]); act(archived.includes(selected.id) ? "Template restored" : "Template archived"); }}> {archived.includes(selected.id) ? "Restore" : "Archive"}</Button><Button variant="coral" onClick={() => act(`Version ${selected.version + 1} staged for preview`)}><Check size={14} /> Save version</Button></div></div></div></div>;
}

function AdminDashboard() {
  const [active, setActive] = useState("Overview");
  const adminNav = [["Overview", LayoutDashboard], ["Businesses", Store], ["Industries", Globe2], ["Templates", Palette], ["Plans", CreditCard], ["Usage", BarChart3], ["Support", LifeBuoy], ["Audit logs", FileText]] as const;
  return <div className="admin-shell"><aside className="admin-rail"><Brand inverse /><div className="admin-label">PLATFORM CONTROL</div>{adminNav.map(([label, Icon]) => <button key={label} onClick={() => setActive(label)} className={active === label ? "active" : ""}><Icon size={16} />{label}</button>)}<div className="admin-rail-bottom"><Pill tone="green"><span className="status-dot" /> All systems normal</Pill><Link href="/">Exit admin <ArrowUpRight size={13} /></Link></div></aside><main className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">NAIJASHOP / SUPER-ADMIN</span><h1>{active}</h1></div><div className="topbar-actions"><button className="icon-btn"><Bell size={17} /></button><div className="admin-avatar">SA</div></div></header><div className="admin-content">{active === "Plans" ? <AdminPlans /> : active === "Templates" ? <TemplateAdmin /> : active === "Industries" ? <IndustryAdmin /> : <><div className="admin-welcome"><div><span className="eyebrow">PLATFORM PULSE</span><h2>Good morning, admin.</h2><p>Here’s the shape of NaijaShop today.</p></div><Button variant="coral" onClick={() => window.alert("Announcement composer is available in the production admin API.")}><Plus size={15} /> New announcement</Button></div><div className="admin-metrics"><MetricCard label="Registered businesses" value="1,248" change="8.4% this month" tone="coral" /><MetricCard label="Active subscriptions" value="786" change="14.2% this month" tone="green" /><MetricCard label="Monthly recurring revenue" value="₦18.4m" change="11.6% this month" /><MetricCard label="AI messages this month" value="42.8k" note="78% within allowance" /></div><div className="admin-grid"><div className="panel tenant-panel"><div className="panel-heading"><div><small className="eyebrow">TENANTS</small><h3>Latest businesses</h3></div><button className="text-btn">View all <ArrowUpRight size={13} /></button></div>{[{ name: "SoleMate", owner: "Tayo Oladimeji", plan: "GROWTH", status: "Healthy" }, { name: "Nuru Skin", owner: "Mariam Yusuf", plan: "STARTER", status: "Healthy" }, { name: "Loom & Line", owner: "Kunle Adebayo", plan: "PRO", status: "Setup" }, { name: "Baba's Pantry", owner: "Babatunde O.", plan: "FREE", status: "Trial" }].map(tenant => <div className="tenant-row" key={tenant.name}><div className="tenant-avatar">{tenant.name.slice(0, 2).toUpperCase()}</div><div><strong>{tenant.name}</strong><span>{tenant.owner}</span></div><Pill tone={tenant.plan === "PRO" ? "coral" : "neutral"}>{tenant.plan}</Pill><span className={`tenant-status ${tenant.status.toLowerCase()}`}><i /> {tenant.status}</span><MoreHorizontal size={16} /></div>)}</div><div className="panel cost-panel"><div className="panel-heading"><div><small className="eyebrow">PLATFORM COSTS</small><h3>December to date</h3></div><MoreHorizontal size={15} /></div><div className="cost-total">₦2.84m <span>total cost</span></div><div className="cost-bar"><i style={{ width: "48%" }} /><i style={{ width: "28%" }} /><i style={{ width: "16%" }} /><i style={{ width: "8%" }} /></div><div className="cost-legend"><span><i className="c1" /> AI inference <strong>₦1.36m</strong></span><span><i className="c2" /> WhatsApp <strong>₦794k</strong></span><span><i className="c3" /> Storage <strong>₦454k</strong></span><span><i className="c4" /> Other <strong>₦227k</strong></span></div><div className="cost-note"><ShieldCheck size={13} /> 82% of usage within funded allowances</div></div></div></>}</div></main></div>;
}

function AdminPlans() {
  const [selected, setSelected] = useState<PlanId>("GROWTH");
  return <div className="admin-plans"><div className="admin-welcome"><div><span className="eyebrow">ENTITLEMENT CONTROL</span><h2>Plans that flex with the business.</h2><p>Edit pricing, limits and feature access without touching page code.</p></div><Button variant="coral"><Plus size={15} /> Create plan</Button></div><div className="admin-plan-layout"><div className="admin-plan-list">{plans.map(plan => <button key={plan.id} className={selected === plan.id ? "selected" : ""} onClick={() => setSelected(plan.id)}><span>{plan.id}</span><strong>{plan.price}<small>/ mo</small></strong><span>{plan.limit}</span><ChevronRight size={15} /></button>)}</div><div className="panel plan-editor"><div className="panel-heading"><div><small className="eyebrow">EDITING PLAN</small><h3>{selected}</h3></div><Pill tone="green"><Check size={12} /> Published</Pill></div><label>Display price<input defaultValue={plans.find(p => p.id === selected)?.price} /></label><label>Product limit<input defaultValue={plans.find(p => p.id === selected)?.limit} /></label><div className="feature-toggle-list"><span>FEATURE ACCESS</span>{["Advanced analytics", "Custom domains", "WhatsApp AI", "Staff management", "Priority support"].map((item, i) => <div key={item}><span>{item}</span><i className={`toggle ${i < (selected === "FREE" ? 0 : selected === "STARTER" ? 1 : selected === "GROWTH" ? 3 : 5) ? "on" : ""}`} /></div>)}</div><Button variant="coral"><Check size={14} /> Save plan changes</Button></div></div></div>;
}

export default function Home() {
  const [path] = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); }, [path]);
  if (path.startsWith("/merchant")) return <MerchantWorkspace />;
  if (path.startsWith("/store/")) return <Storefront />;
  if (path.startsWith("/onboarding")) return <Onboarding />;
  if (path.startsWith("/admin")) return <AdminDashboard />;
  if (path.startsWith("/pricing")) return <div className="standalone-public"><PublicNav /><PricingSection /><HomeFooter /></div>;
  if (path.startsWith("/templates")) return <TemplateLibrary />;
  return <PublicSite />;
}
