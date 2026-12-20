import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useLocation } from "wouter";
import { getIndustryAccent } from "../../../shared/templateArtDirection";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, Heart, LayoutGrid, Monitor, Package, Phone, Search, ShoppingBag, SlidersHorizontal, Sparkles, Tablet, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { formatNaira, readFavourites, saveFavourites, saveIndustry } from "@/lib/demoData";
import {
  previewConfigForTemplate,
  sampleContentForTemplate,
  supportedPagesForComposition,
} from "../../../shared/templateMetadata";

type DesignConfig = {
  composition: "editorial" | "catalogue" | "bento" | "minimal" | "lookbook" | "booking" | "portfolio" | "local" | "trade" | "listing";
  hero: "image" | "split" | "banner" | "center" | "editorial"; font: "serif" | "sans" | "display"; density: "airy" | "balanced" | "dense"; palette: string[]; sections: string[];
  navigation: string; cardStyle: string; industryName: string; industryGroup: string; modules: string[];
};
export type MarketplaceTemplate = {
  id: string; industrySlug: string; industryName: string; industryGroup?: string;
  industrySubcategories?: string[]; name: string; description: string; style: string;
  layout: string; designKey: string; designConfig: DesignConfig; supportedPages?: string[]; supportedFeatures: string[];
  sampleContent?: { heroTitle: string; heroSubtitle: string; ctaLabel: string; categories: string[]; products: string[]; sections: Array<{ title: string; body: string }> };
  previewConfig?: { viewports: string[]; demoMode: boolean; mobile: { width: number; height: number }; tablet: { width: number; height: number } };
  access: "Free" | "Premium"; minPlan: string; featured: boolean; status: string;
  version: number; previewImage: string | null; sortOrder: number;
};

const designStyles = ["Minimalist","Luxury","Editorial","Modern","Corporate","Creative","Bold","Colourful","Dark","Clean","Traditional","African-inspired","Professional","Playful"];
const designLayouts = ["Catalogue-first","Image-led","Editorial","Grid-based","Single-page","Multi-page","Booking-focused","Service-focused","Product-focused","Content-focused"];
const groups = ["Commerce","Food & hospitality","Services","Property & mobility","Creative & professional"];
const designDirectionOptions: Array<{key:string;label:string;composition:DesignConfig["composition"];style:string;layout:string}> = [
  {key:"custom-concept",label:"Custom concept",composition:"editorial",style:"Custom design",layout:"Custom composition"},
  {key:"editorial-luxe",label:"Editorial Luxe",composition:"editorial",style:"Luxury",layout:"Editorial"},
  {key:"catalogue-first",label:"Catalogue First",composition:"catalogue",style:"Clean",layout:"Catalogue-first"},
  {key:"street-culture",label:"Street Culture / Bento",composition:"bento",style:"Bold",layout:"Image-led"},
  {key:"minimal-boutique",label:"Minimal Boutique",composition:"minimal",style:"Minimalist",layout:"Grid-based"},
  {key:"lookbook",label:"Visual Lookbook",composition:"lookbook",style:"Editorial",layout:"Editorial"},
  {key:"booking-studio",label:"Booking Studio",composition:"booking",style:"Professional",layout:"Booking-focused"},
  {key:"portfolio-masonry",label:"Portfolio Masonry",composition:"portfolio",style:"Creative",layout:"Content-focused"},
  {key:"local-trust",label:"Neighbourhood",composition:"local",style:"Traditional",layout:"Single-page"},
  {key:"b2b-trade",label:"Trade Desk",composition:"trade",style:"Corporate",layout:"Product-focused"},
  {key:"structured-listings",label:"Structured Listings",composition:"listing",style:"Modern",layout:"Multi-page"},
  {key:"alt-category-index",label:"Category Index",composition:"catalogue",style:"Clean",layout:"Catalogue-first"},
  {key:"alt-drop-campaign",label:"Drop Campaign",composition:"bento",style:"Colourful",layout:"Image-led"},
  {key:"alt-quick-order",label:"Quick Order Desk",composition:"trade",style:"Modern",layout:"Product-focused"},
  {key:"alt-service-menu",label:"Service Menu",composition:"booking",style:"Minimalist",layout:"Service-focused"},
  {key:"alt-team-practice",label:"Team & Practice",composition:"portfolio",style:"Professional",layout:"Content-focused"},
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

function PreviewAction({ children, onClick, kind = "dark" }: { children: ReactNode; onClick: () => void; kind?: "dark" | "light" | "accent" }) {
  return <button type="button" className={`ns-preview-action action-${kind}`} onClick={onClick}>{children}</button>;
}

export function TemplateSiteRenderer({ template, subcategories = [], device, business, products, live = false }: { template: MarketplaceTemplate; subcategories?: string[]; device: "desktop" | "tablet" | "mobile"; business?: { name: string; slug?: string; description?: string | null; phone?: string | null; contactEmail?: string | null }; products?: Array<{ id: number; name: string; category: string | null; price: string | number; images: string[]; description?: string | null }>; live?: boolean }) {
  const config = template.designConfig || defaultDesign;
  const palette = config.palette?.length === 4 ? [config.palette[0],config.palette[1],getIndustryAccent(template.industrySlug,config.industryGroup,config.palette[2]),config.palette[3]] : defaultDesign.palette;
  const industryName = business?.name || template.industryName || config.industryName || "Your business";
  const categories = subcategories.length ? subcategories : (config.modules?.length ? config.modules : ["Featured","New arrivals","Popular"]);
  const [menuOpen,setMenuOpen] = useState(false);
  const [cart,setCart] = useState(0);
  const [cartItems,setCartItems] = useState<Record<number,number>>({});
  const createOrder = trpc.storefront.createOrder.useMutation({ onSuccess: () => { setSubmitted(true); setCart(0); setCartItems({}); }, onError: error => setOrderError(error.message) });
  const [orderError,setOrderError] = useState("");
  const [activeCategory,setActiveCategory] = useState(categories[0] || "Featured");
  const [panel,setPanel] = useState<"cart"|"booking"|"enquiry"|"quote"|null>(null);
  const [submitted,setSubmitted] = useState(false);
  const image = template.previewImage || "";
  const title = industryName.split(/and|&|,/i)[0].trim();
  const industryBlueprint: Record<string,{title:string;subtitle:string;action:string;eyebrow:string}> = {
    fashion:{title:"A wardrobe with its own point of view.",subtitle:"Discover considered pieces, new collections and the details behind the label.",action:"Shop the collection",eyebrow:"THE COLLECTION / MADE TO BE WORN"},
    "bags-accessories":{title:"Accessories with a considered point of view.",subtitle:"Explore bags, everyday carry and finishing details for your wardrobe.",action:"Explore accessories",eyebrow:"ACCESSORIES / THE FINISHING TOUCH"},
    footwear:{title:"Find your next everyday favourite.",subtitle:"Explore footwear by silhouette, occasion and fit, with the details that make choosing easier.",action:"Explore footwear",eyebrow:"FOOTWEAR / FIND YOUR FIT"},
    "phones-computers":{title:"The right technology for your setup.",subtitle:"Compare devices, useful specifications and support before choosing.",action:"Browse technology",eyebrow:"TECHNOLOGY / CHOOSE WITH CLARITY"},
    "home-appliances":{title:"Thoughtful tools for everyday living.",subtitle:"Explore home appliances with practical details and buying guidance.",action:"Explore appliances",eyebrow:"HOME / EVERYDAY PERFORMANCE"},
    beauty:{title:"A better ritual starts here.",subtitle:"Explore trusted beauty essentials, treatments and a routine made around you.",action:"Explore the edit",eyebrow:"BEAUTY / YOUR DAILY RITUAL"},
    restaurants:{title:"Good food deserves a proper introduction.",subtitle:"Explore the menu, discover house favourites and place an order when you are ready.",action:"Explore the menu",eyebrow:"THE MENU / MADE FRESH"},
    restaurant:{title:"Good food deserves a proper introduction.",subtitle:"Explore the menu, discover house favourites and place an order when you are ready.",action:"Explore the menu",eyebrow:"THE MENU / MADE FRESH"},
    food:{title:"Good food, made easy to find.",subtitle:"Browse today's menu, discover favourites and order directly from the kitchen.",action:"View the menu",eyebrow:"FOOD & DRINK / FRESHLY PREPARED"},
    grocery:{title:"Your neighbourhood market, online.",subtitle:"Shop everyday essentials, fresh produce and pantry staples in one simple place.",action:"Shop groceries",eyebrow:"THE MARKET / EVERYDAY ESSENTIALS"},
    electronics:{title:"The right tech. Clear details.",subtitle:"Compare useful specifications, explore reliable devices and find the right setup.",action:"Browse devices",eyebrow:"TECH / DETAILS THAT MATTER"},
    furniture:{title:"Make room for better living.",subtitle:"Explore considered furniture, useful dimensions and pieces designed for everyday spaces.",action:"Explore the collection",eyebrow:"HOME / OBJECTS FOR LIVING"},
    "real-estate":{title:"Find a place that feels right.",subtitle:"Explore available properties, compare the details and arrange a viewing with confidence.",action:"Explore properties",eyebrow:"PROPERTY / FIND YOUR PLACE"},
    hotel:{title:"Stay somewhere worth remembering.",subtitle:"Explore rooms, amenities and local experiences before planning your next stay.",action:"Explore stays",eyebrow:"HOSPITALITY / YOUR NEXT STAY"},
    hotels:{title:"Stay somewhere worth remembering.",subtitle:"Explore rooms, amenities and local experiences before planning your next stay.",action:"Explore stays",eyebrow:"HOSPITALITY / YOUR NEXT STAY"},
    logistics:{title:"Move it with more certainty.",subtitle:"Explore delivery services, coverage and shipment support from one clear starting point.",action:"Request a delivery",eyebrow:"LOGISTICS / MOVING BUSINESS FORWARD"},
    automotive:{title:"The details behind your next drive.",subtitle:"Explore available vehicles, compare specifications and arrange an inspection.",action:"Browse vehicles",eyebrow:"MOTORING / FIND YOUR NEXT DRIVE"},
    photography:{title:"Stories told through the frame.",subtitle:"Explore selected work, discover the approach and enquire about your next project.",action:"View selected work",eyebrow:"THE PORTFOLIO / SELECTED STORIES"},
    education:{title:"Learn something that moves you forward.",subtitle:"Explore programmes, course details and the next available learning opportunity.",action:"Explore programmes",eyebrow:"LEARNING / BUILD YOUR NEXT SKILL"},
    consulting:{title:"Clear expertise. Practical outcomes.",subtitle:"Explore specialist services, relevant experience and a straightforward way to start a conversation.",action:"Explore services",eyebrow:"EXPERTISE / HERE TO HELP"},
    legal:{title:"Trusted guidance for important decisions.",subtitle:"Explore practice areas, understand the process and arrange a confidential consultation.",action:"Explore practice areas",eyebrow:"LEGAL SERVICES / CLEAR GUIDANCE"},
    accounting:{title:"Clarity for your business finances.",subtitle:"Explore accounting, tax and advisory support for your next stage of growth.",action:"Explore services",eyebrow:"ACCOUNTING / FINANCIAL CLARITY"},
    "digital-agency":{title:"Digital work built around outcomes.",subtitle:"Explore capabilities, selected projects and a practical way to start your brief.",action:"Explore capabilities",eyebrow:"DIGITAL STUDIO / BUILT TO PERFORM"},
    "professional-services":{title:"Clear expertise. Practical outcomes.",subtitle:"Explore specialist services, relevant experience and a straightforward way to start a conversation.",action:"Explore services",eyebrow:"EXPERTISE / HERE TO HELP"}
  };
  const industryHero = industryBlueprint[template.industrySlug] || {title:`${industryName} with a clearer point of view.`,subtitle:business?.description || `Explore ${industryName.toLowerCase()} products, services and useful details in one place.`,action:config.composition==="booking"?"Explore services":config.composition==="trade"?"Request a quote":"Explore the business",eyebrow:`${industryName.toUpperCase()} / MADE FOR YOUR BUSINESS`};

  const addToCart = (productId?: number) => { setCart(value => value + 1); if (live && productId) setCartItems(current => ({ ...current, [productId]: (current[productId] || 0) + 1 })); setPanel("cart"); setSubmitted(false); setOrderError(""); };
  const openLead = () => { setPanel(config.composition === "booking" ? "booking" : config.composition === "trade" ? "quote" : "enquiry"); setSubmitted(false); };
  const nav = <header className={`ns-site-nav nav-${config.composition}`}><button className="ns-site-brand" onClick={() => {setPanel(null);setMenuOpen(false);}}>{title}<small>{config.composition === "portfolio" ? "creative studio" : config.composition === "booking" ? "studio" : "official store"}</small></button><nav className={menuOpen ? "nav-open" : ""}><a href="#preview-collections" onClick={() => setMenuOpen(false)}>Discover</a><a href="#preview-story" onClick={() => setMenuOpen(false)}>Our story</a><a href="#preview-contact" onClick={() => setMenuOpen(false)}>Contact</a></nav><div className="ns-site-nav-actions"><button className="ns-menu-toggle" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle website navigation"><LayoutGrid size={15}/></button><button onClick={() => setPanel("cart")} aria-label="Open basket"><ShoppingBag size={15}/><span>{cart}</span></button></div></header>;
  const hero = <section className={`ns-site-hero hero-${config.hero} device-${device}`} style={{background:palette[0],color:palette[3],gridTemplateColumns:device==="mobile"?"1fr":undefined}}><div className="ns-site-hero-copy"><span className="ns-site-kicker">{industryHero?.eyebrow || `${industryName.toUpperCase()} / MADE WITH INTENTION`}</span><h2>{industryHero?.title || (config.composition === "trade" ? "A better way to source." : config.composition === "booking" ? "Make time for better." : config.composition === "portfolio" ? "Work with a point of view." : config.composition === "listing" ? "Find the right place." : config.composition === "local" ? "Good work. Close to home." : config.composition === "bento" ? "Made to stand apart." : config.composition === "catalogue" ? "Find your next favourite." : config.composition === "minimal" ? "Less, but considered." : "A story worth discovering.")}</h2><p>{business?.description || industryHero?.subtitle || template.description}</p><PreviewAction kind="accent" onClick={industryHero ? () => {if(live)document.getElementById("preview-collections")?.scrollIntoView({behavior:"smooth"});else openLead();} : openLead}>{industryHero?.action || (config.composition === "booking" ? "Explore appointments" : config.composition === "trade" ? "Request trade pricing" : config.composition === "portfolio" ? "Start a project" : config.composition === "listing" ? "Browse listings" : config.composition === "local" ? "Get in touch" : "Explore the collection")} <ArrowUpRight size={13}/></PreviewAction></div>{config.hero !== "center" && <div className="ns-site-hero-media">{image ? <img src={image} alt={`${industryName} template preview`}/> : <div className="ns-generated-art" style={{background:"linear-gradient(135deg,"+palette[1]+","+palette[2]+")"}} aria-hidden="true"/>}<span>{config.sections?.[0] || "The latest edit"}</span></div>}</section>;
  const previewItems = products?.length ? products.slice(0,3).map(item=>({id:String(item.id),productId:item.id,name:item.name,category:item.category||"Featured",price:formatNaira(Number(item.price)),image:item.images?.[0]||image})) : live ? [] : categories.slice(0,3).map((category,index)=>({id:category,productId:undefined as number|undefined,name:sampleProducts[index],category,price:config.composition==="booking"?`From ₦${[15000,28000,45000][index].toLocaleString("en-NG")}`:null,image}));
  const cards = previewItems.length ? previewItems.map((item,index)=><article className="ns-sample-card" key={item.id}><div className="ns-sample-image" style={{background:[palette[1],palette[2],palette[3]][index]}}>{config.composition === "listing" ? <span className="ns-listing-tag">AVAILABLE</span> : item.image ? <img src={item.image} alt={item.name}/> : <div className="ns-generated-art" style={{background:"linear-gradient(135deg,"+palette[1]+","+palette[2]+")"}} aria-hidden="true"/>}</div><small>{item.category.toUpperCase()}</small><strong>{item.name}</strong><span>{item.price || (config.composition === "listing" ? "View details and availability" : "Explore details")}</span>{config.composition !== "portfolio" && <PreviewAction kind="light" onClick={config.composition === "booking" || config.composition === "listing" ? openLead : () => addToCart(item.productId)}>{config.composition === "booking" ? "Book" : config.composition === "listing" ? "View listing" : "Quick add"}</PreviewAction>}</article>) : [<div key="empty-catalogue" className="ns-empty-preview" style={{gridColumn:"1 / -1",padding:"32px",textAlign:"center"}}>{live ? "This storefront is getting its catalogue ready. Products will appear here once published." : "Sample products will appear in this preview."}</div>];
  let content: ReactNode;
  switch(config.composition) {
    case "catalogue":
      content=<section id="preview-collections" className="ns-content ns-catalogue"><div className="ns-content-heading"><span>THE COLLECTION</span><h3>Shop by category</h3><p>Easy discovery, clear choices and a direct route to checkout.</p></div><div className="ns-category-tabs">{categories.slice(0,5).map(category=><button className={activeCategory===category?"active":""} key={category} onClick={()=>setActiveCategory(category)}>{category}</button>)}</div><div className="ns-product-grid">{cards}</div></section>; break;
    case "bento":
      content=<section id="preview-collections" className="ns-content ns-bento"><div className="ns-bento-feature" style={{background:palette[1]}}><span>THE LATEST DROP</span><h3>{activeCategory}</h3><PreviewAction kind="dark" onClick={()=>addToCart(previewItems[0]?.productId)}>Shop the drop <ArrowUpRight size={12}/></PreviewAction></div><div className="ns-bento-side"><div style={{background:palette[2]}}><strong>Designed to move.</strong><span>New season / 01</span></div><div style={{background:palette[3]}}><strong>Made for your everyday.</strong><span>Discover the edit</span></div></div><div className="ns-product-grid">{cards}</div></section>; break;
    case "minimal":
      content=<section id="preview-collections" className="ns-content ns-minimal"><div className="ns-content-heading"><span>A SMALL, CONSIDERED SELECTION</span><h3>Only what matters.</h3></div><div className="ns-product-grid">{cards}</div><p className="ns-minimal-note">Thoughtful choices. Clear information. A quieter way to discover.</p></section>; break;
    case "lookbook":
      content=<section id="preview-collections" className="ns-content ns-lookbook"><div className="ns-content-heading"><span>VISUAL STORIES / 01</span><h3>The current lookbook.</h3></div><div className="ns-lookbook-rail">{cards.map((card,index)=><div key={index} className="ns-lookbook-card" style={{background:palette[index+1]}}>{image ? <img src={image} alt="Lookbook sample"/> : <div className="ns-generated-art" style={{background:"linear-gradient(135deg,"+palette[1]+","+palette[2]+")"}} aria-hidden="true"/>}<strong>{["The new season","Everyday form","A closer look"][index]}</strong></div>)}</div><PreviewAction kind="dark" onClick={()=>addToCart(previewItems[0]?.productId)}>Shop the story <ArrowUpRight size={12}/></PreviewAction></section>; break;
    case "booking":
      content=<section id="preview-collections" className="ns-content ns-booking"><div className="ns-content-heading"><span>OUR SERVICES</span><h3>Choose your experience.</h3><p>{live ? "Ask the business about availability and current pricing." : "Sample service packages with a simple path to request a time."}</p></div><div className="ns-service-list">{cards.map((card,index)=><div key={index}><span>0{index+1}</span><div><strong>{categories[index]}</strong><small>{["A considered first session","Personalised service and care","A complete experience"][index]}</small></div><b>{live ? "Request pricing" : `₦${[15000,28000,45000][index].toLocaleString("en-NG")}`}</b><button onClick={openLead}>Choose <ArrowRight size={12}/></button></div>)}</div></section>; break;
    case "portfolio":
      content=<section id="preview-collections" className="ns-content ns-portfolio"><div className="ns-content-heading"><span>SELECTED WORK / 2026</span><h3>Projects with purpose.</h3></div><div className="ns-masonry">{cards.map((card,index)=><div key={index} className={`ns-masonry-item masonry-${index}`}>{image ? <img src={image} alt="Selected project"/> : <div className="ns-generated-art" style={{background:"linear-gradient(135deg,"+palette[1]+","+palette[2]+")"}} aria-hidden="true"/>}<strong>{["A new perspective","The details matter","Made to last"][index]}</strong><small>{categories[index]}</small></div>)}</div><PreviewAction kind="dark" onClick={openLead}>Discuss a project <ArrowUpRight size={12}/></PreviewAction></section>; break;
    case "local":
      content=<section id="preview-collections" className="ns-content ns-local"><div className="ns-trust-stats">{(live ? [["Local","Serving your area"],["Direct","Customer contact"],["Clear","Service details"]] : [["4.9/5","Sample customer rating"],["1,200+","Sample happy customers"],["Local","Serving your area"]]).map(([value,label])=><div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div><div className="ns-content-heading"><span>WHY PEOPLE CHOOSE US</span><h3>Good service is personal.</h3></div><div className="ns-product-grid">{cards}</div><PreviewAction kind="dark" onClick={openLead}>Contact the business <ArrowUpRight size={12}/></PreviewAction>{!live && <blockquote>“A thoughtful experience from the first conversation to the final detail.”</blockquote>}</section>; break;
    case "trade":
      content=<section id="preview-collections" className="ns-content ns-trade"><div className="ns-content-heading"><span>TRADE CATALOGUE</span><h3>Built for business buyers.</h3><p>Clear specifications, bulk quantities and direct quote requests.</p></div><div className="ns-trade-table"><div className="trade-row trade-head"><span>ITEM / CATEGORY</span><span>ORDER SIZE</span><span>AVAILABILITY</span><span></span></div>{categories.slice(0,5).map((category,index)=><div className="trade-row" key={category}><strong>{category}</strong><span>{live ? "Ask for MOQ" : (10+index*10)+" units +"}</span><span className="trade-available">{live ? "Check availability" : "Sample stock"}</span><button onClick={openLead}>Request price</button></div>)}</div></section>; break;
    case "listing":
      content=<section id="preview-collections" className="ns-content ns-listing"><div className="ns-content-heading"><span>CURATED DISCOVERY</span><h3>Explore available options.</h3></div><div className="ns-listing-filters">{["All listings","Featured","Recently added"].map(tab=><button key={tab} className={activeCategory===tab?"active":""} onClick={()=>setActiveCategory(tab)}>{tab}</button>)}</div><div className="ns-listing-grid">{cards}</div></section>; break;
    default:
      content=<section id="preview-collections" className="ns-content ns-editorial"><div className="ns-content-heading"><span>THE POINT OF VIEW</span><h3>Considered in every detail.</h3></div><div className="ns-editorial-story">{image ? <img src={image} alt="Editorial story"/> : <div className="ns-generated-art" style={{background:"linear-gradient(135deg,"+palette[1]+","+palette[2]+")"}} aria-hidden="true"/>}<div><span>01 / OUR APPROACH</span><h4>Designed around what makes this business different.</h4><p>Thoughtful presentation, useful information and a clear next step for every visitor.</p><PreviewAction kind="dark" onClick={openLead}>Discover our story <ArrowUpRight size={12}/></PreviewAction></div></div><div className="ns-product-grid">{cards}</div></section>;
  }

  const industryExperience = (() => {
    const heading = (eyebrow:string,title:string,copy:string) => <div className="ns-industry-heading"><span>{eyebrow}</span><h3>{title}</h3><p>{copy}</p></div>;
    const categoryTiles = categories.slice(0,4).map((category,index)=><button type="button" key={category} className="ns-industry-category" onClick={()=>setActiveCategory(category)}><span>0{index+1}</span><strong>{category}</strong><ArrowUpRight size={14}/></button>);
    switch (template.industrySlug) {
      case "fashion":
      case "bridal":
      case "modest-fashion":
      case "fashion-rental":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-fashion">{heading("THE EDIT / 01","A collection, not just a catalogue.","Explore the pieces, silhouettes and stories behind this collection.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-industry-feature"><div><span>THE CURRENT EDIT</span><h3>Considered pieces. Personal style.</h3><p>Discover new arrivals, signature pieces and the details that make every look your own.</p><PreviewAction kind="dark" onClick={()=>addToCart(previewItems[0]?.productId)}>Shop the edit <ArrowUpRight size={13}/></PreviewAction></div><div className="ns-industry-feature-art" style={{background:`linear-gradient(145deg,${palette[1]},${palette[2]})`}}><span>NEW SEASON</span></div></div><div className="ns-product-grid">{cards}</div></section>;
      case "footwear":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-footwear">{heading("THE FOOTWEAR ROOM","Made for the way you move.","Browse by style and occasion, then check the fit details before adding to your bag.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Find your fit</strong><span>Clear size guidance before you order.</span></div><div><strong>Made for everyday</strong><span>Comfort, materials and care details.</span></div><div><strong>Need help?</strong><span>Ask about sizing and availability.</span></div></div></section>;
      case "beauty": case "hair-wigs": case "makeup": case "salon": case "nail-studio": case "spa-wellness":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-beauty">{heading("THE BEAUTY EDIT","Your routine, thoughtfully chosen.","Explore products and services with clear details to help you choose what works for you.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-feature beauty-feature"><div><span>PERSONALISED CARE</span><h3>A little time for yourself.</h3><p>Ask about treatments, appointments and recommendations tailored to your needs.</p><PreviewAction kind="dark" onClick={openLead}>Ask about a service <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "restaurants": case "restaurant": case "food": case "bakery": case "catering":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-restaurant">{heading("FROM OUR KITCHEN","A menu worth coming back to.","Browse the menu, see what is popular and add your favourites to the order.")}<div className="ns-menu-tabs">{categoryTiles}</div><div className="ns-menu-board">{previewItems.slice(0,3).map((item,index)=><article key={item.id}><div className="ns-menu-item-art" style={{background:`linear-gradient(145deg,${palette[index+1]},${palette[2]})`}}><span>0{index+1}</span></div><div><small>{item.category}</small><strong>{item.name}</strong><p>Freshly prepared with care. Ask us about today's availability.</p><b>{item.price || "Price on request"}</b></div><button type="button" onClick={()=>addToCart(item.productId)} aria-label={`Add ${item.name} to order`}><ShoppingBag size={15}/> Add</button></article>)}</div><div className="ns-industry-info-strip"><div><strong>Freshly prepared</strong><span>Made to order, every day.</span></div><div><strong>Pickup available</strong><span>Choose your preferred collection.</span></div><div><strong>Need a table?</strong><span>Ask about reservations.</span></div></div></section>;
      case "grocery": case "supermarket": case "drinks":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-grocery">{heading("THE NEIGHBOURHOOD MARKET","Everyday essentials, made simple.","Shop by aisle and add what you need to your basket.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Fresh picks</strong><span>Produce and daily essentials.</span></div><div><strong>Easy restock</strong><span>Build your everyday basket.</span></div><div><strong>Delivery or pickup</strong><span>Choose how to receive your order.</span></div></div></section>;
      case "electronics": case "phones-computers": case "home-appliances": case "gadgets":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-electronics">{heading("THE TECH DESK","Compare the details that matter.","Explore devices with useful specifications, clear pricing and support information.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Product specifications</strong><span>Know what you are buying.</span></div><div><strong>Warranty information</strong><span>Understand available cover.</span></div><div><strong>Ask before you buy</strong><span>Get help choosing a device.</span></div></div></section>;
      case "furniture": case "home-decor":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-furniture">{heading("ROOMS / OBJECTS / LIVING","Make space for what matters.","Explore furniture by room, style and the dimensions that fit your home.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-feature"><div><span>THE ROOM GUIDE</span><h3>See how the pieces come together.</h3><p>Check measurements, materials and care notes before choosing your next piece.</p><PreviewAction kind="dark" onClick={openLead}>Ask about a piece <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "real-estate": case "property":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-property">{heading("PROPERTY COLLECTION","Find a place that fits your plans.","Explore available listings and enquire about the details or arrange a viewing.")}<div className="ns-property-search"><input aria-label="Search properties" placeholder="Area, neighbourhood or property type" value={activeCategory} onChange={event=>setActiveCategory(event.target.value)}/><button type="button" onClick={openLead}><Search size={15}/> Request property options</button></div><div className="ns-listing-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Verified details</strong><span>Ask about availability and terms.</span></div><div><strong>Arrange a viewing</strong><span>Speak directly with an agent.</span></div><div><strong>Local guidance</strong><span>Get help with your search.</span></div></div></section>;
      case "hotel": case "hotels": case "hospitality":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-hospitality">{heading("ROOMS & EXPERIENCES","Your next stay starts here.","Explore rooms, amenities and the details you need before making a reservation.")}<div className="ns-industry-feature"><div><span>PLAN YOUR STAY</span><h3>A stay shaped around you.</h3><p>Ask about room availability, amenities, check-in and special requests.</p><PreviewAction kind="dark" onClick={openLead}>Check availability <ArrowUpRight size={13}/></PreviewAction></div><div className="ns-industry-feature-art" style={{background:`linear-gradient(145deg,${palette[1]},${palette[2]})`}}/></div><div className="ns-product-grid">{cards}</div></section>;
      case "logistics": case "delivery": case "courier":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-logistics">{heading("DELIVERY SERVICES","Move every parcel with confidence.","Choose a delivery service, request a quote or contact the team about a shipment.")}<div className="ns-tracking-card"><div><span>SHIPMENT SUPPORT</span><strong>Need an update on a delivery?</strong><p>Enter your tracking reference or speak with the delivery team.</p></div><form onSubmit={event=>{event.preventDefault();openLead();}}><input required placeholder="Enter tracking reference" aria-label="Tracking reference"/><button type="submit">Request update <ArrowRight size={14}/></button></form></div><div className="ns-industry-category-grid">{categoryTiles}</div><PreviewAction kind="dark" onClick={openLead}>Request a delivery quote <ArrowUpRight size={13}/></PreviewAction></section>;
      case "automotive": case "cars":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-automotive">{heading("VEHICLE COLLECTION","Find the right drive for you.","Explore available vehicles, compare key details and arrange an inspection.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-listing-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Vehicle details</strong><span>Condition, year and specifications.</span></div><div><strong>Arrange inspection</strong><span>Book a viewing with the team.</span></div><div><strong>Trade-in enquiries</strong><span>Discuss your current vehicle.</span></div></div></section>;
      case "photography": case "creative-services":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-photography">{heading("SELECTED STORIES","A portfolio with a point of view.","Explore selected projects, creative services and the stories behind the work.")}<div className="ns-masonry">{cards}</div><div className="ns-industry-feature"><div><span>YOUR NEXT PROJECT</span><h3>Let's make something meaningful.</h3><p>Share a little about your brief, date and the kind of work you have in mind.</p><PreviewAction kind="dark" onClick={openLead}>Start an enquiry <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "education": case "training":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-education">{heading("LEARNING PATHWAYS","Build a skill you can use.","Explore programmes, learning formats and the next step towards your goals.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-course-grid">{categories.slice(0,3).map((category,index)=><article key={category}><span>PROGRAMME 0{index+1}</span><h4>{category}</h4><p>Structured learning with practical guidance and clear outcomes.</p><button type="button" onClick={openLead}>Enquire about course <ArrowRight size={13}/></button></article>)}</div></section>;
      case "professional-services": case "consulting": case "legal": case "accounting": case "digital-agency":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-professional">{heading("HOW WE CAN HELP","Practical expertise, clearly explained.","Explore specialist services, understand the approach and start a focused conversation.")}<div className="ns-service-list">{categories.slice(0,4).map((category,index)=><div key={category}><span>0{index+1}</span><div><strong>{category}</strong><small>Clear scope, thoughtful delivery and a practical next step.</small></div><button type="button" onClick={openLead}>Discuss <ArrowRight size={12}/></button></div>)}</div><div className="ns-industry-feature"><div><span>LET'S TALK</span><h3>Start with the challenge.</h3><p>Tell us what you are working towards and the team will help you find a suitable next step.</p><PreviewAction kind="dark" onClick={openLead}>Book a consultation <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "other": case "water-supply": case "jewelry": case "auto-parts": case "pharmacy": case "books": case "gifts": case "florists": case "general-retail": case "agriculture": case "livestock": case "wholesale": case "digital": case "fashion-accessories": case "textiles": case "kids": case "toys": case "stationery": case "office-supplies": case "packaging": case "manufacturing": case "food-manufacturing": case "import-export": case "water": case "solar": case "automotive-parts": case "motorcycle": case "solar-energy": case "renewable-energy": case "party-supplies": case "crafts": case "handmade": case "optometry": case "veterinary": case "pet-grooming":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-commerce">{heading("THE COLLECTION","Explore the range, clearly presented.","Browse categories, compare the details and choose the right product or package for your needs.")}<div className="ns-industry-category-grid">{categoryTiles}</div><div className="ns-product-grid">{cards}</div><div className="ns-industry-info-strip"><div><strong>Clear product details</strong><span>Useful information before you buy.</span></div><div><strong>Helpful support</strong><span>Ask about options and availability.</span></div><div><strong>Direct ordering</strong><span>Connect with the business.</span></div></div></section>;
      case "event-centres": case "events": case "travel": case "fitness": case "sports": case "cleaning": case "laundry": case "repair": case "tailoring": case "tattoo-piercing": case "nutrition": case "mental-health": case "dentistry": case "diagnostic-labs": case "physiotherapy": case "healthcare": case "online-courses": case "religious": case "nonprofit": case "pets": case "language-schools": case "driving-schools": case "recruitment": case "dance-schools": case "music-schools": case "home-services": case "plumbing": case "electrical": case "pest-control": case "moving": case "waste": case "waste-management": case "security": case "security-services": case "coworking": case "storage": case "hr-consulting": case "government": case "insurance": case "banking": case "fintech": case "solar-energy-services":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-services">{heading("SERVICES / APPOINTMENTS","The right support, made easy to find.","Explore service options, understand the process and make an enquiry or request an appointment.")}<div className="ns-service-list">{categories.slice(0,4).map((category,index)=><div key={category}><span>0{index+1}</span><div><strong>{category}</strong><small>Clear service information, practical guidance and a straightforward next step.</small></div><button type="button" onClick={openLead}>Enquire <ArrowRight size={12}/></button></div>)}</div><div className="ns-industry-feature"><div><span>START HERE</span><h3>Tell us what you need.</h3><p>The team can help you understand availability, timing and the right service.</p><PreviewAction kind="dark" onClick={openLead}>Make an enquiry <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "interior": case "interior-architecture": case "construction": case "printing": case "entertainment": case "art-galleries": case "marine-services":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-studio">{heading("SELECTED WORK / OUR APPROACH","A closer look at the work behind the name.","Explore selected projects, capabilities and the people or process behind each result.")}<div className="ns-masonry">{cards}</div><div className="ns-industry-feature"><div><span>LET'S WORK TOGETHER</span><h3>Start with a conversation.</h3><p>Share your brief and the team will help you understand the next step.</p><PreviewAction kind="dark" onClick={openLead}>Discuss a project <ArrowUpRight size={13}/></PreviewAction></div></div></section>;
      case "property-management": case "car-rentals": case "rentals": case "transport": case "equipment-rental": case "event-rentals":
        return <section id={template.designKey.startsWith("alt-")?"preview-collections":"preview-industry-experience"} className="ns-industry-experience industry-discovery">{heading("FIND / COMPARE / ENQUIRE","Find the right option for your plans.","Explore current availability, compare key details and contact the team to arrange the next step.")}<div className="ns-property-search"><input aria-label="Search available options" placeholder="Search by location, type or requirement" value={activeCategory} onChange={event=>setActiveCategory(event.target.value)}/><button type="button" onClick={openLead}><Search size={15}/> Request options</button></div><div className="ns-listing-grid">{cards}</div></section>;
      default:
        return null;
    }
  })();
  const alternateExperience = (() => {
    const key = template.designKey;
    const heading = (eyebrow:string,title:string,copy:string) => <div className="ns-industry-heading"><span>{eyebrow}</span><h3>{title}</h3><p>{copy}</p></div>;
    switch(key) {
      case "alt-category-index":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-category-index">{heading("BROWSE BY CATEGORY","Everything has its place.","Start with a category, then explore the products and details that matter.")}<div className="alt-index-layout"><aside>{categories.slice(0,6).map((item,index)=><button key={item} onClick={()=>setActiveCategory(item)} className={activeCategory===item?"active":""}><span>0{index+1}</span>{item}<ArrowRight size={13}/></button>)}</aside><div className="ns-product-grid">{cards}</div></div></section>;
      case "alt-drop-campaign":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-drop-campaign"><div className="alt-campaign-cover"><span>LIMITED / NEW RELEASE</span><h3>The next chapter starts here.</h3><p>A focused edit of the latest products, services or collections.</p><PreviewAction kind="accent" onClick={()=>document.getElementById("alt-campaign-products")?.scrollIntoView({behavior:"smooth"})}>Explore the release <ArrowUpRight size={13}/></PreviewAction></div><div id="alt-campaign-products" className="alt-campaign-products">{cards}</div></section>;
      case "alt-quick-order":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-quick-order">{heading("QUICK ORDER","Get straight to what you need.","A compact order desk for popular products and repeat purchases.")}<div className="alt-order-list">{previewItems.map((item,index)=><article key={item.id}><div><small>0{index+1} / {item.category}</small><strong>{item.name}</strong><span>{item.price||"Ask for current pricing"}</span></div><PreviewAction kind="dark" onClick={()=>addToCart(item.productId)}>Add to order <ShoppingBag size={13}/></PreviewAction></article>)}</div></section>;
      case "alt-service-menu":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-service-menu">{heading("SERVICES & PACKAGES","Choose the support you need.","Clear service options, useful inclusions and a direct way to make a request.")}<div className="alt-package-grid">{categories.slice(0,4).map((item,index)=><article key={item}><span>OPTION 0{index+1}</span><h4>{item}</h4><p>Includes a clear scope, helpful guidance and a defined next step.</p><PreviewAction kind="dark" onClick={openLead}>Request this service <ArrowUpRight size={13}/></PreviewAction></article>)}</div></section>;
      case "alt-team-practice":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-team-practice">{heading("THE PEOPLE BEHIND THE WORK","Meet the team and the approach.","Introduce the people, capabilities and experience customers can rely on.")}<div className="alt-team-grid">{categories.slice(0,4).map((item,index)=><article key={item}><div className="alt-team-monogram">{item.slice(0,1).toUpperCase()}</div><span>AREA 0{index+1}</span><strong>{item}</strong><p>Experienced support with a clear process and practical outcomes.</p></article>)}</div><PreviewAction kind="dark" onClick={openLead}>Speak with the team <ArrowUpRight size={12}/></PreviewAction></section>;
      case "alt-property-finder":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-property-finder">{heading("PROPERTY FINDER","Search with a clearer starting point.","Filter by area or property type, then contact the team about a viewing.")}<div className="alt-property-search"><input aria-label="Property area" placeholder="Enter area or neighbourhood" value={activeCategory} onChange={event=>setActiveCategory(event.target.value)}/><select aria-label="Property type" onChange={event=>setActiveCategory(event.target.value)}><option>Any property type</option>{categories.map(item=><option key={item}>{item}</option>)}</select><button onClick={openLead}>Send property brief <Search size={13}/></button></div><div className="ns-listing-grid">{cards}</div></section>;
      case "alt-availability":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-availability">{heading("SAMPLE TIMES / REQUEST","Find a time that works.","These are example times. Send a request and the team will confirm availability.")}<div className="alt-availability-grid">{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((day,index)=><button key={day} onClick={openLead}><span>{day}</span><strong>{["9:00 AM","10:30 AM","12:00 PM","2:00 PM","3:30 PM","11:00 AM"][index]}</strong><small>Request this slot</small></button>)}</div></section>;
      case "alt-wholesale-quote":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-wholesale-quote">{heading("TRADE / BULK / SUPPLY","A clearer way to request a quote.","Review product groups and share the quantities or specifications you need.")}<div className="alt-quote-table">{categories.slice(0,5).map((item,index)=><div key={item}><span>0{index+1}</span><strong>{item}</strong><small>Ask for current availability</small><button onClick={openLead}>Request pricing <ArrowRight size={12}/></button></div>)}</div></section>;
      case "alt-case-study":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-case-study">{heading("SELECTED PROJECTS","The thinking behind the outcome.","Explore selected work, the approach taken and what the work set out to achieve.")}<div className="alt-case-grid">{categories.slice(0,3).map((item,index)=><article key={item}><span>CASE STUDY / 0{index+1}</span><h4>{item}</h4><p>From the initial brief to the finished result, see how the details came together.</p><PreviewAction kind="light" onClick={openLead}>Discuss a similar project <ArrowUpRight size={12}/></PreviewAction></article>)}</div></section>;
      case "alt-local-guide":
        return <section id="preview-alt-design" className="ns-alternate-experience alt-local-guide">{heading("YOUR LOCAL GUIDE","Good service starts with clear information.","See what is available, where the business operates and how to get in touch.")}<div className="alt-local-panels"><div><span>WHAT WE OFFER</span>{categories.slice(0,4).map(item=><strong key={item}>{item}</strong>)}</div><div><span>GET IN TOUCH</span><h4>Have a question?</h4><p>Ask about availability, service areas or the best way to get started.</p><PreviewAction kind="dark" onClick={openLead}>Contact the business <ArrowUpRight size={12}/></PreviewAction></div></div></section>;
      default:return null;
    }
  })();
  const configuredSections = <section className={`ns-section-rail rail-${config.composition}`} id="preview-story">{config.sections.slice(1,6).map((section,index)=><article key={`${section}-${index}`}><span>0{index+2} / {industryName.toUpperCase()}</span><strong>{section}</strong><p>{index===0?`A closer look at what makes ${industryName.toLowerCase()} different.`:index===1?"Useful details, thoughtfully presented for the people you serve.":"Explore the next part of the experience and find the right next step."}</p></article>)}</section>;
  const footer = <footer id="preview-contact" className={`ns-preview-footer footer-${config.composition}`}><div><strong>{title}</strong><span>{config.composition==="portfolio"?"Independent creative practice":config.composition==="trade"?"Trade supply and fulfilment":config.composition==="booking"?"Appointments and service enquiries":"Made for good business."}</span></div><div><span>Contact</span><strong>{business?.contactEmail || "hello@yourbusiness.ng"}</strong><strong>{business?.phone || "+234 800 000 0000"}</strong></div>{config.composition==="trade"?<div><span>TRADE SUPPORT</span><strong>Bulk orders</strong><strong>Delivery coverage</strong></div>:config.composition==="booking"?<div><span>BOOKINGS</span><strong>Request a time</strong><strong>Service information</strong></div>:<div><span>Follow along</span><strong>Instagram / WhatsApp</strong></div>}<small>© 2026 {industryName}. {live ? "Official business storefront." : "Sample content for template preview."}</small></footer>;
  return <div className={`ns-preview-site composition-${config.composition} design-${template.designKey} font-${config.font} density-${config.density} device-${device}`} data-template-id={template.id} data-design-key={template.designKey} data-industry-slug={template.industrySlug} style={{"--ns-ink":palette[0],"--ns-soft":palette[1],"--ns-accent":palette[2],"--ns-paper":palette[3]} as CSSProperties}>{nav}{hero}{template.designKey.startsWith("alt-")?null:content}{industryExperience}{alternateExperience}{configuredSections}{footer}{panel && <div className="ns-preview-panel"><button className="ns-panel-close" onClick={()=>setPanel(null)} aria-label="Close panel"><X size={15}/></button>{submitted ? <><Check size={22}/><h4>{live ? "Order request sent" : "Request received"}</h4><p>{live ? "The business has received your pickup order request." : "This is a sample preview interaction."}</p></> : <><span className="ns-site-kicker">PREVIEW INTERACTION</span><h4>{panel==="cart" ? `Your bag · ${cart} item(s)` : panel==="booking" ? "Request an appointment" : panel==="quote" ? "Request trade pricing" : "Send an enquiry"}</h4>{panel==="cart" && live && business?.slug ? <form onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);createOrder.mutate({slug:business.slug!,customerName:String(data.get("customerName")||""),customerPhone:String(data.get("customerPhone")||""),customerEmail:String(data.get("customerEmail")||""),fulfillmentMethod:"pickup",items:Object.entries(cartItems).map(([productId,quantity])=>({productId:Number(productId),quantity}))});}}><p>Place a pickup order with {business.name}. The business will follow up to confirm.</p><input name="customerName" required placeholder="Your full name"/><input name="customerPhone" required placeholder="Phone number"/><input name="customerEmail" type="email" placeholder="Email address (optional)"/>{orderError&&<small className="ns-order-error">{orderError}</small>}<button type="submit" disabled={createOrder.isPending||!Object.keys(cartItems).length}>{createOrder.isPending?"Sending order…":"Place pickup order"} <ArrowUpRight size={12}/></button></form> : panel==="cart" ? <><p>Your sample items are saved in this preview basket.</p><PreviewAction onClick={()=>setSubmitted(true)} kind="accent">Continue to sample checkout</PreviewAction></> : live ? <div className="ns-live-contact"><p>Contact {business?.name || "the business"} directly to discuss your request.</p>{business?.contactEmail&&<a href={`mailto:${business.contactEmail}?subject=${encodeURIComponent("Website enquiry")}`}>Email the business</a>}{business?.phone&&<a href={`tel:${business.phone}`}>Call {business.phone}</a>}</div> : <form onSubmit={event=>{event.preventDefault();setSubmitted(true);}}><input required placeholder="Your name"/><input required type="email" placeholder="Email address"/><textarea placeholder={panel==="booking"?"Preferred date or service":"Tell us what you need"} rows={3}/><button type="submit">Send sample request <ArrowUpRight size={12}/></button></form>}</>}</div>}</div>;
}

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
  const businessesQuery = trpc.businesses.list.useQuery(undefined, { enabled: !!user.data });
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
    const business = businessesQuery.data?.[0];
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
    if (businessesQuery.isLoading) { setSelectionError("Checking your business workspace…"); return; }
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
            {templates.map(template => (
              <article className="ns-template-card" key={template.id} data-template-id={template.id} data-industry-slug={template.industrySlug} data-design-key={template.designKey} data-composition={template.designConfig.composition}>
                <div className={`ns-template-art art-${template.designConfig.composition}`} style={{ background: template.designConfig.palette?.[1] || "#e8e1d8" }}>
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
                    <button onClick={() => useTemplate(template)} disabled={selectTemplate.isPending || user.isLoading || (!!user.data && businessesQuery.isLoading)}>Use template <ArrowUpRight size={13} /></button>
                  </div>
                </div>
              </article>
            ))}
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
    const config: DesignConfig = {
      ...selected.designConfig, composition, hero, font, density, palette, navigation, cardStyle,
      sections: sections.split("\n").map(value => value.trim()).filter(Boolean),
      industryName: assignedIndustry?.name || selected.industryName,
      industryGroup: assignedIndustry?.group || selected.industryGroup || "Commerce",
      modules,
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
              <button onClick={() => setPreview({ ...selected, name, description, industrySlug, industryName: industriesQuery.data?.find(item => item.id === industrySlug)?.name || selected.industryName, industrySubcategories: industriesQuery.data?.find(item => item.id === industrySlug)?.subcategories || selected.industrySubcategories, style, layout, access, minPlan, featured, previewImage, designKey, supportedPages: supportedPagesText.split("\n").map(value => value.trim()).filter(Boolean), designConfig: { ...selected.designConfig, composition, hero, font, density, palette, navigation, cardStyle, sections: sections.split("\n").filter(Boolean), industryName: industriesQuery.data?.find(item => item.id === industrySlug)?.name || selected.industryName, industryGroup: industriesQuery.data?.find(item => item.id === industrySlug)?.group || selected.industryGroup || "Commerce", modules: industriesQuery.data?.find(item => item.id === industrySlug)?.modules || selected.designConfig.modules } } as MarketplaceTemplate)}><Eye size={14} /> Preview changes</button>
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
