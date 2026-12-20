import type {
  ContentVariant, DesignDensity, DesignRecipe, HeroVariant, MotionVariant, NavVariant,
  StoryVariant, SurfaceVariant, TypeVariant,
} from "./templateDesign";
import { DESIGN_RECIPES } from "./templateDesign";
import { getIndustryAccent } from "./templateArtDirection";
import { imageryKeyForIndustry } from "./templateImagery";

export type IndustryFamily =
  | "fashion-editorial"
  | "accessories-luxury"
  | "footwear-commerce"
  | "beauty-ritual"
  | "food-menu"
  | "catering-events"
  | "hospitality-stay"
  | "property-search"
  | "automotive-inventory"
  | "logistics-coverage"
  | "health-clinical"
  | "education-learning"
  | "professional-trust"
  | "creative-portfolio"
  | "home-trade"
  | "community-local";

export type ConversionFlow = "cart" | "order" | "booking" | "enquiry" | "quote" | "viewing" | "reservation" | "enrolment";

export type IndustryArtDirection = {
  slug: string;
  label: string;
  family: IndustryFamily;
  accent: string;
  headline: string;
  subhead: string;
  cta: string;
  eyebrow: string;
  signature: string;
  signatureSection: string;
  conversion: ConversionFlow;
  imageryKey: string;
};

export type FamilyArtDirection = {
  key: IndustryFamily;
  label: string;
  tagline: string;
  heroMap: Partial<Record<HeroVariant, HeroVariant>>;
  contentMap: Partial<Record<ContentVariant, ContentVariant>>;
  storyMap: Partial<Record<StoryVariant, StoryVariant>>;
  navMap: Partial<Record<NavVariant, NavVariant>>;
  sectionLibrary: string[];
  type: TypeVariant;
  surface: SurfaceVariant;
  density: DesignDensity;
  motion: MotionVariant;
  conversion: ConversionFlow;
  imageryKey: string;
};

export type ResolvedIndustryDesign = DesignRecipe & {
  artDirection: IndustryArtDirection;
  artFamily: IndustryFamily;
  artSignature: string;
  conversion: ConversionFlow;
};

export const FAMILY_ART_DIRECTION: Record<IndustryFamily, FamilyArtDirection> = {
  "fashion-editorial": {
    key: "fashion-editorial", label: "Fashion editorial", tagline: "COLLECTIONS / STORIES / FIT",
    heroMap: { "editorial-split":"campaign-cover", "cinematic":"lookbook", "centered-type":"centered-type", "collage":"collage", "bento":"editorial-split", "search":"statement", "booking":"cinematic", "menu":"split-panel", "lookbook":"bento", "statement":"product-stage", "product-stage":"product-focus", "split-panel":"craft-detail" },
    contentMap: { "editorial-grid":"collection-grid", "dense-grid":"dense-grid", "masonry":"lookbook-rail", "rail":"rail", "bento":"bento", "spec-list":"size-fit", "menu-list":"lookbook", "property-grid":"masonry", "lookbook":"editorial-grid", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"split", "stack":"stack", "numbers":"numbers", "quote":"quote", "process":"process", "gallery":"gallery", "accordion":"accordion", "tabs":"tabs", "manifesto":"manifesto" },
    navMap: { "minimal":"centered", "centered":"overlay", "split":"minimal", "overlay":"pill", "sidebar":"split", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["The current collection", "Fabric and fit", "The lookbook", "Designer notes", "Size and care", "Customer stories", "Visit the studio", "The next drop"],
    type: "serif-editorial", surface: "paper", density: "airy", motion: "parallax",
    conversion: "cart", imageryKey: "fashion-editorial",
  },
  "accessories-luxury": {
    key: "accessories-luxury", label: "Accessories and luxury", tagline: "MATERIALS / FINISH / GIFTING",
    heroMap: { "editorial-split":"craft-detail", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"product-focus", "search":"editorial-split", "booking":"split-panel", "menu":"cinematic", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-stage", "split-panel":"bento" },
    contentMap: { "editorial-grid":"craft-detail", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"gift-edit", "bento":"bento", "spec-list":"spec-list", "menu-list":"lookbook", "property-grid":"property-grid", "lookbook":"editorial-grid", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"numbers", "stack":"quote", "numbers":"process", "quote":"gallery", "process":"accordion", "gallery":"tabs", "accordion":"manifesto", "tabs":"split", "manifesto":"stack" },
    navMap: { "minimal":"centered", "centered":"minimal", "split":"split", "overlay":"pill", "sidebar":"overlay", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["Materials and craftsmanship", "The gift edit", "Finish and detail", "Collection story", "Care and authenticity", "Client notes", "Boutique visit", "The archive"],
    type: "serif-classic", surface: "paper", density: "airy", motion: "reveal",
    conversion: "cart", imageryKey: "accessories-luxury",
  },
  "footwear-commerce": {
    key: "footwear-commerce", label: "Footwear commerce", tagline: "SILHOUETTES / FIT / EVERYDAY",
    heroMap: { "editorial-split":"product-focus", "cinematic":"campaign-cover", "centered-type":"product-stage", "collage":"collage", "bento":"inventory-grid", "search":"search-results", "booking":"split-panel", "menu":"editorial-split", "lookbook":"lookbook", "statement":"statement", "product-stage":"centered-type", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"collection-grid", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"size-fit", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"process", "stack":"gallery", "numbers":"accordion", "quote":"tabs", "process":"manifesto", "gallery":"split", "accordion":"stack", "tabs":"numbers", "manifesto":"quote" },
    navMap: { "minimal":"utility", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"centered", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Find your fit", "Size and fit guide", "The current range", "Colour and variation", "Care and materials", "Delivery and returns", "Customer fit notes", "The next drop"],
    type: "sans-modern", surface: "soft", density: "balanced", motion: "hover-lift",
    conversion: "cart", imageryKey: "footwear-commerce",
  },
  "beauty-ritual": {
    key: "beauty-ritual", label: "Beauty and ritual", tagline: "TREATMENTS / PRODUCTS / AFTERCARE",
    heroMap: { "editorial-split":"campaign-cover", "cinematic":"cinematic", "centered-type":"centered-type", "collage":"collage", "bento":"product-focus", "search":"editorial-split", "booking":"service-trust", "menu":"menu-board", "lookbook":"lookbook", "statement":"statement", "product-stage":"craft-detail", "split-panel":"split-panel" },
    contentMap: { "editorial-grid":"collection-grid", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"craft-detail", "menu-list":"service-pricing", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"clinic-services", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"accordion", "stack":"tabs", "numbers":"manifesto", "quote":"split", "process":"stack", "gallery":"numbers", "accordion":"quote", "tabs":"process", "manifesto":"gallery" },
    navMap: { "minimal":"centered", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"overlay", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["The treatment menu", "Before and after", "Products and ingredients", "Meet your practitioner", "Aftercare", "Client rituals", "Booking and preparation", "The studio"],
    type: "serif-editorial", surface: "soft", density: "airy", motion: "reveal",
    conversion: "booking", imageryKey: "beauty-ritual",
  },
  "food-menu": {
    key: "food-menu", label: "Food and menu", tagline: "MENU / ORDERING / HOURS",
    heroMap: { "editorial-split":"menu-board", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"shelf", "search":"search-results", "booking":"split-panel", "menu":"editorial-split", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"booking" },
    contentMap: { "editorial-grid":"menu-board", "dense-grid":"shelf", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"manifesto", "stack":"split", "numbers":"stack", "quote":"numbers", "process":"quote", "gallery":"process", "accordion":"gallery", "tabs":"accordion", "manifesto":"tabs" },
    navMap: { "minimal":"utility", "centered":"split", "split":"centered", "overlay":"minimal", "sidebar":"pill", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Today's menu", "House favourites", "Ordering and delivery", "Opening hours", "The kitchen", "Dietary notes", "Customer favourites", "Visit us"],
    type: "sans-friendly", surface: "paper", density: "balanced", motion: "hover-lift",
    conversion: "order", imageryKey: "food-menu",
  },
  "catering-events": {
    key: "catering-events", label: "Catering and events", tagline: "PACKAGES / GUESTS / QUOTES",
    heroMap: { "editorial-split":"package-board", "cinematic":"event-gallery", "centered-type":"centered-type", "collage":"collage", "bento":"campaign-cover", "search":"search-results", "booking":"service-trust", "menu":"menu-board", "lookbook":"lookbook", "statement":"statement", "product-stage":"split-panel", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"package-tiers", "dense-grid":"event-gallery", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-board", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"stack", "stack":"numbers", "numbers":"quote", "quote":"process", "process":"gallery", "gallery":"accordion", "accordion":"tabs", "tabs":"manifesto", "manifesto":"split" },
    navMap: { "minimal":"split", "centered":"centered", "split":"minimal", "overlay":"pill", "sidebar":"overlay", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["Event packages", "Guest count and menu", "Previous events", "Service tiers", "How we plan", "Request a quote", "Dietary and service notes", "The team"],
    type: "serif-classic", surface: "soft", density: "balanced", motion: "reveal",
    conversion: "quote", imageryKey: "catering-events",
  },
  "hospitality-stay": {
    key: "hospitality-stay", label: "Hospitality and stays", tagline: "ROOMS / AMENITIES / AVAILABILITY",
    heroMap: { "editorial-split":"stay-gallery", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"event-gallery", "search":"search-results", "booking":"service-trust", "menu":"menu-board", "lookbook":"lookbook", "statement":"statement", "product-stage":"split-panel", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"room-list", "dense-grid":"dense-grid", "masonry":"event-gallery", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-board", "property-grid":"property-results", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"quote", "stack":"process", "numbers":"gallery", "quote":"accordion", "process":"tabs", "gallery":"manifesto", "accordion":"split", "tabs":"stack", "manifesto":"numbers" },
    navMap: { "minimal":"centered", "centered":"overlay", "split":"minimal", "overlay":"split", "sidebar":"pill", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["Rooms and suites", "Amenities", "The local area", "Availability", "Dining", "Guest notes", "Check-in and policies", "Plan your stay"],
    type: "serif-editorial", surface: "split", density: "airy", motion: "parallax",
    conversion: "reservation", imageryKey: "hospitality-stay",
  },
  "property-search": {
    key: "property-search", label: "Property search", tagline: "LISTINGS / LOCATION / VIEWINGS",
    heroMap: { "editorial-split":"search-results", "cinematic":"stay-gallery", "centered-type":"centered-type", "collage":"collage", "bento":"inventory-grid", "search":"editorial-split", "booking":"service-trust", "menu":"split-panel", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"property-results", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"gallery", "stack":"accordion", "numbers":"tabs", "quote":"manifesto", "process":"split", "gallery":"stack", "accordion":"numbers", "tabs":"quote", "manifesto":"process" },
    navMap: { "minimal":"utility", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"centered", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Search available properties", "Featured listings", "Neighbourhood guide", "Property specifications", "Viewing process", "Agent contact", "Recently viewed", "Market notes"],
    type: "sans-modern", surface: "paper", density: "balanced", motion: "hover-lift",
    conversion: "viewing", imageryKey: "property-search",
  },
  "automotive-inventory": {
    key: "automotive-inventory", label: "Automotive inventory", tagline: "INVENTORY / SPECS / INSPECTION",
    heroMap: { "editorial-split":"inventory-grid", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"product-focus", "search":"search-results", "booking":"service-trust", "menu":"split-panel", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-stage", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"vehicle-list", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"inventory-grid", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"tabs", "stack":"manifesto", "numbers":"split", "quote":"stack", "process":"numbers", "gallery":"quote", "accordion":"process", "tabs":"gallery", "manifesto":"accordion" },
    navMap: { "minimal":"utility", "centered":"split", "split":"pill", "overlay":"minimal", "sidebar":"centered", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Available vehicles", "Compare specifications", "Inspection and test drive", "Finance and trade-in", "Service history", "Delivery and paperwork", "Customer reviews", "Visit the showroom"],
    type: "sans-modern", surface: "grid", density: "dense", motion: "none",
    conversion: "enquiry", imageryKey: "automotive-inventory",
  },
  "logistics-coverage": {
    key: "logistics-coverage", label: "Logistics and coverage", tagline: "COVERAGE / SHIPMENTS / QUOTES",
    heroMap: { "editorial-split":"coverage-map", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"inventory-grid", "search":"search-results", "booking":"service-trust", "menu":"split-panel", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"trade-spec" },
    contentMap: { "editorial-grid":"coverage-list", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"inventory-grid", "spec-list":"trade-spec", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"split", "stack":"stack", "numbers":"numbers", "quote":"quote", "process":"process", "gallery":"gallery", "accordion":"accordion", "tabs":"tabs", "manifesto":"manifesto" },
    navMap: { "minimal":"utility", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"centered", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Coverage and routes", "Shipment options", "Delivery timelines", "Business accounts", "Tracking and support", "Request a quote", "Warehousing", "Contact operations"],
    type: "mono-technical", surface: "grid", density: "dense", motion: "none",
    conversion: "quote", imageryKey: "logistics-coverage",
  },
  "health-clinical": {
    key: "health-clinical", label: "Health and clinical care", tagline: "CARE / PRACTITIONERS / APPOINTMENTS",
    heroMap: { "editorial-split":"service-trust", "cinematic":"stay-gallery", "centered-type":"centered-type", "collage":"collage", "bento":"product-focus", "search":"search-results", "booking":"booking", "menu":"menu-board", "lookbook":"lookbook", "statement":"statement", "product-stage":"split-panel", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"clinic-services", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"numbers", "stack":"quote", "numbers":"process", "quote":"gallery", "process":"accordion", "gallery":"tabs", "accordion":"manifesto", "tabs":"split", "manifesto":"stack" },
    navMap: { "minimal":"centered", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"utility", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Services and treatments", "Meet the practitioners", "Appointments and preparation", "Patient guidance", "Fees and insurance", "Facilities", "Patient stories", "Contact the clinic"],
    type: "sans-friendly", surface: "soft", density: "balanced", motion: "reveal",
    conversion: "booking", imageryKey: "health-clinical",
  },
  "education-learning": {
    key: "education-learning", label: "Education and learning", tagline: "PROGRAMMES / CURRICULUM / ENROLMENT",
    heroMap: { "editorial-split":"course-catalogue", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"event-gallery", "search":"search-results", "booking":"service-trust", "menu":"split-panel", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"course-list", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"event-gallery", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"process", "stack":"gallery", "numbers":"accordion", "quote":"tabs", "process":"manifesto", "gallery":"split", "accordion":"stack", "tabs":"numbers", "manifesto":"quote" },
    navMap: { "minimal":"centered", "centered":"split", "split":"minimal", "overlay":"pill", "sidebar":"utility", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Programmes and courses", "Curriculum and outcomes", "Meet the instructors", "Enrolment steps", "Student stories", "Fees and schedules", "Campus and facilities", "Talk to admissions"],
    type: "sans-friendly", surface: "paper", density: "balanced", motion: "hover-lift",
    conversion: "enrolment", imageryKey: "education-learning",
  },
  "professional-trust": {
    key: "professional-trust", label: "Professional services", tagline: "EXPERTISE / OUTCOMES / CONSULTATION",
    heroMap: { "editorial-split":"case-study", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"service-trust", "search":"search-results", "booking":"split-panel", "menu":"trade-spec", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"case-study-grid", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"accordion", "stack":"tabs", "numbers":"manifesto", "quote":"split", "process":"stack", "gallery":"numbers", "accordion":"quote", "tabs":"process", "manifesto":"gallery" },
    navMap: { "minimal":"centered", "centered":"split", "split":"minimal", "overlay":"utility", "sidebar":"pill", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Areas of expertise", "Selected outcomes", "How we work", "Meet the team", "Credentials and trust", "Fees and engagement", "Client notes", "Start a conversation"],
    type: "serif-editorial", surface: "paper", density: "balanced", motion: "reveal",
    conversion: "enquiry", imageryKey: "professional-trust",
  },
  "creative-portfolio": {
    key: "creative-portfolio", label: "Creative portfolio", tagline: "WORK / PROCESS / ENQUIRIES",
    heroMap: { "editorial-split":"case-study", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"event-gallery", "search":"search-results", "booking":"service-trust", "menu":"split-panel", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"case-study-grid", "dense-grid":"event-gallery", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"manifesto", "stack":"split", "numbers":"stack", "quote":"numbers", "process":"quote", "gallery":"process", "accordion":"gallery", "tabs":"accordion", "manifesto":"tabs" },
    navMap: { "minimal":"overlay", "centered":"minimal", "split":"centered", "overlay":"split", "sidebar":"pill", "utility":"utility", "pill":"sidebar" },
    sectionLibrary: ["Selected work", "The approach", "Process", "Capabilities", "Studio profile", "Client notes", "Start a project", "The archive"],
    type: "display-bold", surface: "ink", density: "airy", motion: "parallax",
    conversion: "enquiry", imageryKey: "creative-portfolio",
  },
  "home-trade": {
    key: "home-trade", label: "Home and trade services", tagline: "SCOPE / QUOTES / COVERAGE",
    heroMap: { "editorial-split":"service-trust", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"inventory-grid", "search":"search-results", "booking":"booking", "menu":"trade-spec", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"split-panel" },
    contentMap: { "editorial-grid":"service-pricing", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"inventory-grid", "spec-list":"trade-spec", "menu-list":"menu-list", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-list", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"stack", "stack":"numbers", "numbers":"quote", "quote":"process", "process":"gallery", "gallery":"accordion", "accordion":"tabs", "tabs":"manifesto", "manifesto":"split" },
    navMap: { "minimal":"utility", "centered":"split", "split":"minimal", "overlay":"centered", "sidebar":"pill", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["Services and scope", "Project gallery", "How we quote", "Coverage and response", "Credentials", "Customer reviews", "Request a quote", "Contact the team"],
    type: "sans-modern", surface: "grid", density: "dense", motion: "none",
    conversion: "quote", imageryKey: "home-trade",
  },
  "community-local": {
    key: "community-local", label: "Community and local business", tagline: "PEOPLE / PLACE / CONTACT",
    heroMap: { "editorial-split":"local-welcome", "cinematic":"campaign-cover", "centered-type":"centered-type", "collage":"collage", "bento":"shelf", "search":"search-results", "booking":"service-trust", "menu":"menu-board", "lookbook":"lookbook", "statement":"statement", "product-stage":"product-focus", "split-panel":"cinematic" },
    contentMap: { "editorial-grid":"shelf", "dense-grid":"dense-grid", "masonry":"masonry", "rail":"rail", "bento":"bento", "spec-list":"spec-list", "menu-list":"menu-board", "property-grid":"property-grid", "lookbook":"lookbook", "service-list":"service-pricing", "case-grid":"case-grid", "timeline":"timeline" },
    storyMap: { "split":"quote", "stack":"process", "numbers":"gallery", "quote":"accordion", "process":"tabs", "gallery":"manifesto", "accordion":"split", "tabs":"stack", "manifesto":"numbers" },
    navMap: { "minimal":"minimal", "centered":"centered", "split":"split", "overlay":"utility", "sidebar":"pill", "utility":"overlay", "pill":"sidebar" },
    sectionLibrary: ["What we offer", "Our story", "Why people choose us", "Opening hours", "Location and directions", "Customer notes", "Community work", "Get in touch"],
    type: "sans-friendly", surface: "paper", density: "balanced", motion: "none",
    conversion: "enquiry", imageryKey: "community-local",
  },
};

export const INDUSTRY_ART_DIRECTION: Record<string, IndustryArtDirection> = {
  "agriculture": { slug: "agriculture", label: "Agriculture and farm produce", family: "community-local", accent: "ACCENT", headline: "Good produce starts with good practice.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "AGRICULTURE AND FARM PRODUCE / PEOPLE / PLACE / CONTACT", signature: "Seasonal availability", signatureSection: "Seasonal availability", conversion: "enquiry", imageryKey: "community-local" },
  "auto-parts": { slug: "auto-parts", label: "Auto parts and accessories", family: "automotive-inventory", accent: "ACCENT", headline: "The right part, clearly specified.", subhead: "Browse available vehicles, compare specifications and arrange an inspection.", cta: "Browse vehicles", eyebrow: "AUTO PARTS AND ACCESSORIES / INVENTORY / SPECS / INSPECTION", signature: "Parts compatibility", signatureSection: "Parts compatibility", conversion: "enquiry", imageryKey: "automotive-inventory" },
  "bags-accessories": { slug: "bags-accessories", label: "Bags and accessories", family: "accessories-luxury", accent: "ACCENT", headline: "Accessories with a considered point of view.", subhead: "Discover materials, finishes and gift-ready pieces, with the details that make choosing easier.", cta: "Explore the pieces", eyebrow: "BAGS AND ACCESSORIES / MATERIALS / FINISH / GIFTING", signature: "Materials and finish", signatureSection: "Materials and finish", conversion: "cart", imageryKey: "accessories-luxury" },
  "beauty": { slug: "beauty", label: "Beauty and skincare", family: "beauty-ritual", accent: "ACCENT", headline: "A better ritual starts here.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "BEAUTY AND SKINCARE / TREATMENTS / PRODUCTS / AFTERCARE", signature: "The product ritual", signatureSection: "The product ritual", conversion: "booking", imageryKey: "beauty-ritual" },
  "books": { slug: "books", label: "Bookstores and publishing", family: "community-local", accent: "ACCENT", headline: "A shelf worth spending time with.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "BOOKSTORES AND PUBLISHING / PEOPLE / PLACE / CONTACT", signature: "The shelves", signatureSection: "The shelves", conversion: "cart", imageryKey: "community-local" },
  "bridal": { slug: "bridal", label: "Bridal and occasionwear", family: "fashion-editorial", accent: "ACCENT", headline: "A dress for the day you will remember.", subhead: "Explore collections, fabric and fit details, and a simple way to shop the pieces that feel like you.", cta: "Shop the collection", eyebrow: "BRIDAL AND OCCASIONWEAR / COLLECTIONS / STORIES / FIT", signature: "The bridal collection", signatureSection: "The bridal collection", conversion: "enquiry", imageryKey: "fashion-editorial" },
  "crafts": { slug: "crafts", label: "Craft and handmade businesses", family: "community-local", accent: "ACCENT", headline: "Made by hand, with a story behind it.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "CRAFT AND HANDMADE BUSINESSES / PEOPLE / PLACE / CONTACT", signature: "Made by hand", signatureSection: "Made by hand", conversion: "cart", imageryKey: "community-local" },
  "drinks": { slug: "drinks", label: "Drinks and beverages", family: "food-menu", accent: "ACCENT", headline: "Something worth pouring.", subhead: "See the menu, current favourites and ordering details before you visit or order.", cta: "View the menu", eyebrow: "DRINKS AND BEVERAGES / MENU / ORDERING / HOURS", signature: "The drinks list", signatureSection: "The drinks list", conversion: "order", imageryKey: "food-menu" },
  "electronics": { slug: "electronics", label: "Electronics and gadgets", family: "footwear-commerce", accent: "ACCENT", headline: "The right technology, clearly compared.", subhead: "Compare silhouettes, sizes and fit notes, then choose the pair that works for your day.", cta: "Find your fit", eyebrow: "ELECTRONICS AND GADGETS / SILHOUETTES / FIT / EVERYDAY", signature: "Compare specifications", signatureSection: "Compare specifications", conversion: "cart", imageryKey: "electronics" },
  "event-rentals": { slug: "event-rentals", label: "Event equipment rentals", family: "catering-events", accent: "ACCENT", headline: "Everything your event needs, ready to go.", subhead: "Compare packages, guest counts and event menus, then request a quote for your date.", cta: "Request a quote", eyebrow: "EVENT EQUIPMENT RENTALS / PACKAGES / GUESTS / QUOTES", signature: "Rental packages", signatureSection: "Rental packages", conversion: "quote", imageryKey: "catering-events" },
  "fashion": { slug: "fashion", label: "Fashion and clothing", family: "fashion-editorial", accent: "ACCENT", headline: "A wardrobe with its own point of view.", subhead: "Explore collections, fabric and fit details, and a simple way to shop the pieces that feel like you.", cta: "Shop the collection", eyebrow: "FASHION AND CLOTHING / COLLECTIONS / STORIES / FIT", signature: "The current collection", signatureSection: "The current collection", conversion: "cart", imageryKey: "fashion-editorial" },
  "fashion-rental": { slug: "fashion-rental", label: "Fashion rental", family: "fashion-editorial", accent: "ACCENT", headline: "Wear the moment, then send it back.", subhead: "Explore collections, fabric and fit details, and a simple way to shop the pieces that feel like you.", cta: "Shop the collection", eyebrow: "FASHION RENTAL / COLLECTIONS / STORIES / FIT", signature: "Rental edits", signatureSection: "Rental edits", conversion: "cart", imageryKey: "fashion-editorial" },
  "florists": { slug: "florists", label: "Florists", family: "community-local", accent: "ACCENT", headline: "Flowers with a point of view.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "FLORISTS / PEOPLE / PLACE / CONTACT", signature: "Today's arrangements", signatureSection: "Today's arrangements", conversion: "order", imageryKey: "community-local" },
  "food-manufacturing": { slug: "food-manufacturing", label: "Food manufacturing and processing", family: "food-menu", accent: "ACCENT", headline: "Good food, made at scale.", subhead: "See the menu, current favourites and ordering details before you visit or order.", cta: "View the menu", eyebrow: "FOOD MANUFACTURING AND PROCESSING / MENU / ORDERING / HOURS", signature: "Production and supply", signatureSection: "Production and supply", conversion: "quote", imageryKey: "food-menu" },
  "footwear": { slug: "footwear", label: "Shoes and footwear", family: "footwear-commerce", accent: "ACCENT", headline: "Find your next everyday favourite.", subhead: "Compare silhouettes, sizes and fit notes, then choose the pair that works for your day.", cta: "Find your fit", eyebrow: "SHOES AND FOOTWEAR / SILHOUETTES / FIT / EVERYDAY", signature: "Size and fit guide", signatureSection: "Size and fit guide", conversion: "cart", imageryKey: "footwear-commerce" },
  "furniture": { slug: "furniture", label: "Furniture and home decor", family: "accessories-luxury", accent: "ACCENT", headline: "Make room for better living.", subhead: "Discover materials, finishes and gift-ready pieces, with the details that make choosing easier.", cta: "Explore the pieces", eyebrow: "FURNITURE AND HOME DECOR / MATERIALS / FINISH / GIFTING", signature: "Materials and dimensions", signatureSection: "Materials and dimensions", conversion: "cart", imageryKey: "accessories-luxury" },
  "general-retail": { slug: "general-retail", label: "General retail and wholesale", family: "community-local", accent: "ACCENT", headline: "Everyday essentials, thoughtfully chosen.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "GENERAL RETAIL AND WHOLESALE / PEOPLE / PLACE / CONTACT", signature: "Shop the range", signatureSection: "Shop the range", conversion: "cart", imageryKey: "community-local" },
  "gifts": { slug: "gifts", label: "Gift shops", family: "accessories-luxury", accent: "ACCENT", headline: "A gift that feels considered.", subhead: "Discover materials, finishes and gift-ready pieces, with the details that make choosing easier.", cta: "Explore the pieces", eyebrow: "GIFT SHOPS / MATERIALS / FINISH / GIFTING", signature: "The gift edit", signatureSection: "The gift edit", conversion: "cart", imageryKey: "accessories-luxury" },
  "grocery": { slug: "grocery", label: "Groceries and supermarkets", family: "food-menu", accent: "ACCENT", headline: "Your neighbourhood market, online.", subhead: "See the menu, current favourites and ordering details before you visit or order.", cta: "View the menu", eyebrow: "GROCERIES AND SUPERMARKETS / MENU / ORDERING / HOURS", signature: "Shop by aisle", signatureSection: "Shop by aisle", conversion: "order", imageryKey: "food-menu" },
  "hair-wigs": { slug: "hair-wigs", label: "Hair and wigs", family: "beauty-ritual", accent: "ACCENT", headline: "Texture, length and a look that feels like you.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "HAIR AND WIGS / TREATMENTS / PRODUCTS / AFTERCARE", signature: "Texture and length", signatureSection: "Texture and length", conversion: "cart", imageryKey: "beauty-ritual" },
  "handmade": { slug: "handmade", label: "Handmade product brands", family: "community-local", accent: "ACCENT", headline: "Small-batch work with a human touch.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "HANDMADE PRODUCT BRANDS / PEOPLE / PLACE / CONTACT", signature: "The maker's story", signatureSection: "The maker's story", conversion: "cart", imageryKey: "community-local" },
  "home-appliances": { slug: "home-appliances", label: "Home appliances", family: "footwear-commerce", accent: "ACCENT", headline: "Thoughtful tools for everyday living.", subhead: "Compare silhouettes, sizes and fit notes, then choose the pair that works for your day.", cta: "Find your fit", eyebrow: "HOME APPLIANCES / SILHOUETTES / FIT / EVERYDAY", signature: "Compare appliances", signatureSection: "Compare appliances", conversion: "cart", imageryKey: "electronics" },
  "import-export": { slug: "import-export", label: "Import and export businesses", family: "logistics-coverage", accent: "ACCENT", headline: "Move goods across borders with clarity.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "IMPORT AND EXPORT BUSINESSES / COVERAGE / SHIPMENTS / QUOTES", signature: "Trade routes and clearance", signatureSection: "Trade routes and clearance", conversion: "quote", imageryKey: "logistics-coverage" },
  "jewelry": { slug: "jewelry", label: "Jewellery and watches", family: "accessories-luxury", accent: "ACCENT", headline: "Detail you can see. Quality you can feel.", subhead: "Discover materials, finishes and gift-ready pieces, with the details that make choosing easier.", cta: "Explore the pieces", eyebrow: "JEWELLERY AND WATCHES / MATERIALS / FINISH / GIFTING", signature: "Craftsmanship and materials", signatureSection: "Craftsmanship and materials", conversion: "cart", imageryKey: "accessories-luxury" },
  "livestock": { slug: "livestock", label: "Livestock and poultry", family: "community-local", accent: "ACCENT", headline: "Healthy stock, clearly presented.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "LIVESTOCK AND POULTRY / PEOPLE / PLACE / CONTACT", signature: "Stock and supply", signatureSection: "Stock and supply", conversion: "enquiry", imageryKey: "community-local" },
  "makeup": { slug: "makeup", label: "Cosmetics and makeup", family: "beauty-ritual", accent: "ACCENT", headline: "A shade for every version of you.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "COSMETICS AND MAKEUP / TREATMENTS / PRODUCTS / AFTERCARE", signature: "Shades and finishes", signatureSection: "Shades and finishes", conversion: "cart", imageryKey: "beauty-ritual" },
  "manufacturing": { slug: "manufacturing", label: "Manufacturing businesses", family: "home-trade", accent: "ACCENT", headline: "Precision, capacity and reliable delivery.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "MANUFACTURING BUSINESSES / SCOPE / QUOTES / COVERAGE", signature: "Capabilities and capacity", signatureSection: "Capabilities and capacity", conversion: "quote", imageryKey: "home-trade" },
  "modest-fashion": { slug: "modest-fashion", label: "Modest fashion", family: "fashion-editorial", accent: "ACCENT", headline: "Modest dressing, with a modern point of view.", subhead: "Explore collections, fabric and fit details, and a simple way to shop the pieces that feel like you.", cta: "Shop the collection", eyebrow: "MODEST FASHION / COLLECTIONS / STORIES / FIT", signature: "The modest edit", signatureSection: "The modest edit", conversion: "cart", imageryKey: "fashion-editorial" },
  "office-supplies": { slug: "office-supplies", label: "Office supplies and equipment", family: "community-local", accent: "ACCENT", headline: "Everything the working day needs.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "OFFICE SUPPLIES AND EQUIPMENT / PEOPLE / PLACE / CONTACT", signature: "Shop by category", signatureSection: "Shop by category", conversion: "cart", imageryKey: "community-local" },
  "packaging": { slug: "packaging", label: "Packaging and packaging supplies", family: "home-trade", accent: "ACCENT", headline: "Packaging that protects and presents.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "PACKAGING AND PACKAGING SUPPLIES / SCOPE / QUOTES / COVERAGE", signature: "Packaging formats", signatureSection: "Packaging formats", conversion: "quote", imageryKey: "home-trade" },
  "party-supplies": { slug: "party-supplies", label: "Party supplies and gifts", family: "catering-events", accent: "ACCENT", headline: "Everything the celebration needs.", subhead: "Compare packages, guest counts and event menus, then request a quote for your date.", cta: "Request a quote", eyebrow: "PARTY SUPPLIES AND GIFTS / PACKAGES / GUESTS / QUOTES", signature: "Party packages", signatureSection: "Party packages", conversion: "cart", imageryKey: "catering-events" },
  "pharmacy": { slug: "pharmacy", label: "Pharmacies", family: "health-clinical", accent: "ACCENT", headline: "Care close to home.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "PHARMACIES / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Health services", signatureSection: "Health services", conversion: "order", imageryKey: "health-clinical" },
  "phones-computers": { slug: "phones-computers", label: "Phones and computers", family: "footwear-commerce", accent: "ACCENT", headline: "The right device for the way you work.", subhead: "Compare silhouettes, sizes and fit notes, then choose the pair that works for your day.", cta: "Find your fit", eyebrow: "PHONES AND COMPUTERS / SILHOUETTES / FIT / EVERYDAY", signature: "Compare devices", signatureSection: "Compare devices", conversion: "cart", imageryKey: "electronics" },
  "solar-energy": { slug: "solar-energy", label: "Solar and renewable energy", family: "home-trade", accent: "ACCENT", headline: "Power that pays you back.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "SOLAR AND RENEWABLE ENERGY / SCOPE / QUOTES / COVERAGE", signature: "Systems and savings", signatureSection: "Systems and savings", conversion: "quote", imageryKey: "home-trade" },
  "stationery": { slug: "stationery", label: "Stationery and school supplies", family: "community-local", accent: "ACCENT", headline: "Good tools for good work.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "STATIONERY AND SCHOOL SUPPLIES / PEOPLE / PLACE / CONTACT", signature: "Shop the shelves", signatureSection: "Shop the shelves", conversion: "cart", imageryKey: "community-local" },
  "water-supply": { slug: "water-supply", label: "Water supply and treatment", family: "home-trade", accent: "ACCENT", headline: "Clean water, reliably delivered.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "WATER SUPPLY AND TREATMENT / SCOPE / QUOTES / COVERAGE", signature: "Treatment and supply", signatureSection: "Treatment and supply", conversion: "quote", imageryKey: "home-trade" },
  "wholesale": { slug: "wholesale", label: "Wholesale and distribution", family: "logistics-coverage", accent: "ACCENT", headline: "A clearer way to source at scale.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "WHOLESALE AND DISTRIBUTION / COVERAGE / SHIPMENTS / QUOTES", signature: "Bulk catalogue", signatureSection: "Bulk catalogue", conversion: "quote", imageryKey: "logistics-coverage" },
  "accounting": { slug: "accounting", label: "Accounting and finance services", family: "professional-trust", accent: "ACCENT", headline: "Clarity for your business finances.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "ACCOUNTING AND FINANCE SERVICES / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Services and fees", signatureSection: "Services and fees", conversion: "enquiry", imageryKey: "professional-trust" },
  "art-galleries": { slug: "art-galleries", label: "Art galleries and exhibitions", family: "creative-portfolio", accent: "ACCENT", headline: "Art worth taking time with.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "ART GALLERIES AND EXHIBITIONS / WORK / PROCESS / ENQUIRIES", signature: "Current exhibition", signatureSection: "Current exhibition", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "consulting": { slug: "consulting", label: "Professional consulting", family: "professional-trust", accent: "ACCENT", headline: "Clear expertise. Practical outcomes.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "PROFESSIONAL CONSULTING / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Areas of expertise", signatureSection: "Areas of expertise", conversion: "enquiry", imageryKey: "professional-trust" },
  "digital": { slug: "digital", label: "Digital products and online services", family: "creative-portfolio", accent: "ACCENT", headline: "Digital work built around outcomes.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "DIGITAL PRODUCTS AND ONLINE SERVICES / WORK / PROCESS / ENQUIRIES", signature: "Products and platforms", signatureSection: "Products and platforms", conversion: "cart", imageryKey: "creative-portfolio" },
  "digital-agency": { slug: "digital-agency", label: "Digital agencies", family: "creative-portfolio", accent: "ACCENT", headline: "Digital work built around outcomes.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "DIGITAL AGENCIES / WORK / PROCESS / ENQUIRIES", signature: "Selected work", signatureSection: "Selected work", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "entertainment": { slug: "entertainment", label: "Entertainment and talent", family: "creative-portfolio", accent: "ACCENT", headline: "Talent that holds the room.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "ENTERTAINMENT AND TALENT / WORK / PROCESS / ENQUIRIES", signature: "Roster and shows", signatureSection: "Roster and shows", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "fintech": { slug: "fintech", label: "Fintech and financial technology", family: "professional-trust", accent: "ACCENT", headline: "Financial tools people can trust.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "FINTECH AND FINANCIAL TECHNOLOGY / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Products and trust", signatureSection: "Products and trust", conversion: "enquiry", imageryKey: "professional-trust" },
  "hr-consulting": { slug: "hr-consulting", label: "Human resources consulting", family: "professional-trust", accent: "ACCENT", headline: "Better people decisions, made clearly.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "HUMAN RESOURCES CONSULTING / EXPERTISE / OUTCOMES / CONSULTATION", signature: "People services", signatureSection: "People services", conversion: "enquiry", imageryKey: "professional-trust" },
  "insurance": { slug: "insurance", label: "Insurance brokers and agencies", family: "professional-trust", accent: "ACCENT", headline: "Cover that makes sense.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "INSURANCE BROKERS AND AGENCIES / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Cover and claims", signatureSection: "Cover and claims", conversion: "quote", imageryKey: "professional-trust" },
  "interior": { slug: "interior", label: "Interior design", family: "creative-portfolio", accent: "ACCENT", headline: "Rooms with a point of view.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "INTERIOR DESIGN / WORK / PROCESS / ENQUIRIES", signature: "Selected interiors", signatureSection: "Selected interiors", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "interior-architecture": { slug: "interior-architecture", label: "Architecture and building design", family: "creative-portfolio", accent: "ACCENT", headline: "Spaces designed around how you live.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "ARCHITECTURE AND BUILDING DESIGN / WORK / PROCESS / ENQUIRIES", signature: "Selected projects", signatureSection: "Selected projects", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "legal": { slug: "legal", label: "Legal services", family: "professional-trust", accent: "ACCENT", headline: "Trusted guidance for important decisions.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "LEGAL SERVICES / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Practice areas", signatureSection: "Practice areas", conversion: "enquiry", imageryKey: "professional-trust" },
  "other": { slug: "other", label: "Other business", family: "community-local", accent: "ACCENT", headline: "A clear home for your business.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "OTHER BUSINESS / PEOPLE / PLACE / CONTACT", signature: "What we offer", signatureSection: "What we offer", conversion: "enquiry", imageryKey: "community-local" },
  "photography": { slug: "photography", label: "Photography and videography", family: "creative-portfolio", accent: "ACCENT", headline: "Stories told through the frame.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "PHOTOGRAPHY AND VIDEOGRAPHY / WORK / PROCESS / ENQUIRIES", signature: "Selected work", signatureSection: "Selected work", conversion: "enquiry", imageryKey: "creative-portfolio" },
  "printing": { slug: "printing", label: "Printing and branding", family: "creative-portfolio", accent: "ACCENT", headline: "Print that carries the brand.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "PRINTING AND BRANDING / WORK / PROCESS / ENQUIRIES", signature: "Print and brand work", signatureSection: "Print and brand work", conversion: "quote", imageryKey: "creative-portfolio" },
  "bakery": { slug: "bakery", label: "Bakeries and confectioneries", family: "food-menu", accent: "ACCENT", headline: "Baked fresh, made for the occasion.", subhead: "See the menu, current favourites and ordering details before you visit or order.", cta: "View the menu", eyebrow: "BAKERIES AND CONFECTIONERIES / MENU / ORDERING / HOURS", signature: "Cakes and bakes", signatureSection: "Cakes and bakes", conversion: "order", imageryKey: "food-menu" },
  "catering": { slug: "catering", label: "Catering services", family: "catering-events", accent: "ACCENT", headline: "A table your guests will remember.", subhead: "Compare packages, guest counts and event menus, then request a quote for your date.", cta: "Request a quote", eyebrow: "CATERING SERVICES / PACKAGES / GUESTS / QUOTES", signature: "Event packages", signatureSection: "Event packages", conversion: "quote", imageryKey: "catering-events" },
  "hotel": { slug: "hotel", label: "Hotels and hospitality", family: "hospitality-stay", accent: "ACCENT", headline: "Stay somewhere worth remembering.", subhead: "Explore rooms, amenities and local experiences, then check availability for your stay.", cta: "Check availability", eyebrow: "HOTELS AND HOSPITALITY / ROOMS / AMENITIES / AVAILABILITY", signature: "Rooms and suites", signatureSection: "Rooms and suites", conversion: "reservation", imageryKey: "hospitality-stay" },
  "restaurant": { slug: "restaurant", label: "Food and restaurants", family: "food-menu", accent: "ACCENT", headline: "Good food deserves a proper introduction.", subhead: "See the menu, current favourites and ordering details before you visit or order.", cta: "View the menu", eyebrow: "FOOD AND RESTAURANTS / MENU / ORDERING / HOURS", signature: "Today's menu", signatureSection: "Today's menu", conversion: "order", imageryKey: "food-menu" },
  "automotive": { slug: "automotive", label: "Automobile sales", family: "automotive-inventory", accent: "ACCENT", headline: "The details behind your next drive.", subhead: "Browse available vehicles, compare specifications and arrange an inspection.", cta: "Browse vehicles", eyebrow: "AUTOMOBILE SALES / INVENTORY / SPECS / INSPECTION", signature: "Available vehicles", signatureSection: "Available vehicles", conversion: "enquiry", imageryKey: "automotive-inventory" },
  "car-rentals": { slug: "car-rentals", label: "Car rentals", family: "automotive-inventory", accent: "ACCENT", headline: "The right car for the journey.", subhead: "Browse available vehicles, compare specifications and arrange an inspection.", cta: "Browse vehicles", eyebrow: "CAR RENTALS / INVENTORY / SPECS / INSPECTION", signature: "Rental fleet", signatureSection: "Rental fleet", conversion: "reservation", imageryKey: "automotive-inventory" },
  "construction": { slug: "construction", label: "Construction and building", family: "home-trade", accent: "ACCENT", headline: "Built with clarity from the first conversation.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "CONSTRUCTION AND BUILDING / SCOPE / QUOTES / COVERAGE", signature: "Projects and scope", signatureSection: "Projects and scope", conversion: "quote", imageryKey: "home-trade" },
  "coworking": { slug: "coworking", label: "Coworking and serviced offices", family: "hospitality-stay", accent: "ACCENT", headline: "A workspace that works for you.", subhead: "Explore rooms, amenities and local experiences, then check availability for your stay.", cta: "Check availability", eyebrow: "COWORKING AND SERVICED OFFICES / ROOMS / AMENITIES / AVAILABILITY", signature: "Workspaces and plans", signatureSection: "Workspaces and plans", conversion: "reservation", imageryKey: "hospitality-stay" },
  "logistics": { slug: "logistics", label: "Transportation and logistics", family: "logistics-coverage", accent: "ACCENT", headline: "Move it with more certainty.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "TRANSPORTATION AND LOGISTICS / COVERAGE / SHIPMENTS / QUOTES", signature: "Coverage and routes", signatureSection: "Coverage and routes", conversion: "quote", imageryKey: "logistics-coverage" },
  "marine-services": { slug: "marine-services", label: "Marine and maritime services", family: "logistics-coverage", accent: "ACCENT", headline: "Marine work, handled with precision.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "MARINE AND MARITIME SERVICES / COVERAGE / SHIPMENTS / QUOTES", signature: "Marine services", signatureSection: "Marine services", conversion: "quote", imageryKey: "logistics-coverage" },
  "property-management": { slug: "property-management", label: "Property management", family: "property-search", accent: "ACCENT", headline: "Property, properly managed.", subhead: "Search available properties, compare key facts and request a viewing with confidence.", cta: "Search properties", eyebrow: "PROPERTY MANAGEMENT / LISTINGS / LOCATION / VIEWINGS", signature: "Management services", signatureSection: "Management services", conversion: "enquiry", imageryKey: "property-search" },
  "real-estate": { slug: "real-estate", label: "Real estate", family: "property-search", accent: "ACCENT", headline: "Find a place that feels right.", subhead: "Search available properties, compare key facts and request a viewing with confidence.", cta: "Search properties", eyebrow: "REAL ESTATE / LISTINGS / LOCATION / VIEWINGS", signature: "Search properties", signatureSection: "Search properties", conversion: "viewing", imageryKey: "property-search" },
  "rentals": { slug: "rentals", label: "Equipment and asset rentals", family: "property-search", accent: "ACCENT", headline: "The right equipment, ready when you are.", subhead: "Search available properties, compare key facts and request a viewing with confidence.", cta: "Search properties", eyebrow: "EQUIPMENT AND ASSET RENTALS / LISTINGS / LOCATION / VIEWINGS", signature: "Rental catalogue", signatureSection: "Rental catalogue", conversion: "quote", imageryKey: "property-search" },
  "storage": { slug: "storage", label: "Storage and warehousing", family: "logistics-coverage", accent: "ACCENT", headline: "Space for what matters.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "STORAGE AND WAREHOUSING / COVERAGE / SHIPMENTS / QUOTES", signature: "Storage options", signatureSection: "Storage options", conversion: "quote", imageryKey: "logistics-coverage" },
  "cleaning": { slug: "cleaning", label: "Cleaning services", family: "home-trade", accent: "ACCENT", headline: "A cleaner space, without the stress.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "CLEANING SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Cleaning packages", signatureSection: "Cleaning packages", conversion: "quote", imageryKey: "home-trade" },
  "dance-schools": { slug: "dance-schools", label: "Dance schools and studios", family: "education-learning", accent: "ACCENT", headline: "Find your rhythm.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "DANCE SCHOOLS AND STUDIOS / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Classes and styles", signatureSection: "Classes and styles", conversion: "enrolment", imageryKey: "education-learning" },
  "dentistry": { slug: "dentistry", label: "Dental clinics and orthodontics", family: "health-clinical", accent: "ACCENT", headline: "A healthier smile, with clear care.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "DENTAL CLINICS AND ORTHODONTICS / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Treatments", signatureSection: "Treatments", conversion: "booking", imageryKey: "health-clinical" },
  "diagnostic-labs": { slug: "diagnostic-labs", label: "Diagnostic laboratories", family: "health-clinical", accent: "ACCENT", headline: "Clear answers, handled with care.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "DIAGNOSTIC LABORATORIES / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Tests and results", signatureSection: "Tests and results", conversion: "booking", imageryKey: "health-clinical" },
  "driving-schools": { slug: "driving-schools", label: "Driving schools", family: "education-learning", accent: "ACCENT", headline: "Learn to drive with confidence.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "DRIVING SCHOOLS / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Lessons and packages", signatureSection: "Lessons and packages", conversion: "enrolment", imageryKey: "education-learning" },
  "education": { slug: "education", label: "Education and schools", family: "education-learning", accent: "ACCENT", headline: "Learn something that moves you forward.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "EDUCATION AND SCHOOLS / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Programmes and courses", signatureSection: "Programmes and courses", conversion: "enrolment", imageryKey: "education-learning" },
  "electrical": { slug: "electrical", label: "Electrical services", family: "home-trade", accent: "ACCENT", headline: "Safe electrical work, clearly scoped.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "ELECTRICAL SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Electrical services", signatureSection: "Electrical services", conversion: "quote", imageryKey: "home-trade" },
  "event-centres": { slug: "event-centres", label: "Event centres and venues", family: "catering-events", accent: "ACCENT", headline: "A venue for the moment.", subhead: "Compare packages, guest counts and event menus, then request a quote for your date.", cta: "Request a quote", eyebrow: "EVENT CENTRES AND VENUES / PACKAGES / GUESTS / QUOTES", signature: "Venue packages", signatureSection: "Venue packages", conversion: "quote", imageryKey: "catering-events" },
  "events": { slug: "events", label: "Event planning", family: "catering-events", accent: "ACCENT", headline: "Events planned with care.", subhead: "Compare packages, guest counts and event menus, then request a quote for your date.", cta: "Request a quote", eyebrow: "EVENT PLANNING / PACKAGES / GUESTS / QUOTES", signature: "Planning packages", signatureSection: "Planning packages", conversion: "quote", imageryKey: "catering-events" },
  "fitness": { slug: "fitness", label: "Fitness and gyms", family: "health-clinical", accent: "ACCENT", headline: "Training that fits your life.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "FITNESS AND GYMS / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Memberships and classes", signatureSection: "Memberships and classes", conversion: "booking", imageryKey: "health-clinical" },
  "healthcare": { slug: "healthcare", label: "Clinics and healthcare", family: "health-clinical", accent: "ACCENT", headline: "Care that starts with listening.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "CLINICS AND HEALTHCARE / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Services and appointments", signatureSection: "Services and appointments", conversion: "booking", imageryKey: "health-clinical" },
  "home-services": { slug: "home-services", label: "Home improvement services", family: "home-trade", accent: "ACCENT", headline: "Home improvements, properly handled.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "HOME IMPROVEMENT SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Services and scope", signatureSection: "Services and scope", conversion: "quote", imageryKey: "home-trade" },
  "language-schools": { slug: "language-schools", label: "Language schools and translation", family: "education-learning", accent: "ACCENT", headline: "A new language, a wider world.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "LANGUAGE SCHOOLS AND TRANSLATION / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Languages and levels", signatureSection: "Languages and levels", conversion: "enrolment", imageryKey: "education-learning" },
  "laundry": { slug: "laundry", label: "Laundry and dry cleaning", family: "home-trade", accent: "ACCENT", headline: "Clean clothes, back when promised.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "LAUNDRY AND DRY CLEANING / SCOPE / QUOTES / COVERAGE", signature: "Laundry services", signatureSection: "Laundry services", conversion: "order", imageryKey: "home-trade" },
  "mental-health": { slug: "mental-health", label: "Counselling and mental health", family: "health-clinical", accent: "ACCENT", headline: "A confidential space to be heard.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "COUNSELLING AND MENTAL HEALTH / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Support and sessions", signatureSection: "Support and sessions", conversion: "booking", imageryKey: "health-clinical" },
  "moving": { slug: "moving", label: "Moving and relocation", family: "logistics-coverage", accent: "ACCENT", headline: "A move that feels handled.", subhead: "Check coverage, service options and delivery timelines, then request a quote.", cta: "Request a quote", eyebrow: "MOVING AND RELOCATION / COVERAGE / SHIPMENTS / QUOTES", signature: "Moving services", signatureSection: "Moving services", conversion: "quote", imageryKey: "logistics-coverage" },
  "music-schools": { slug: "music-schools", label: "Music schools and tutors", family: "education-learning", accent: "ACCENT", headline: "Learn the instrument you love.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "MUSIC SCHOOLS AND TUTORS / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Instruments and lessons", signatureSection: "Instruments and lessons", conversion: "enrolment", imageryKey: "education-learning" },
  "nail-studio": { slug: "nail-studio", label: "Nail studios and technicians", family: "beauty-ritual", accent: "ACCENT", headline: "Details that finish the look.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "NAIL STUDIOS AND TECHNICIANS / TREATMENTS / PRODUCTS / AFTERCARE", signature: "Nail services", signatureSection: "Nail services", conversion: "booking", imageryKey: "beauty-ritual" },
  "nonprofit": { slug: "nonprofit", label: "Nonprofits and charities", family: "community-local", accent: "ACCENT", headline: "Change, made together.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "NONPROFITS AND CHARITIES / PEOPLE / PLACE / CONTACT", signature: "Our mission", signatureSection: "Our mission", conversion: "enquiry", imageryKey: "community-local" },
  "nutrition": { slug: "nutrition", label: "Nutrition and diet services", family: "health-clinical", accent: "ACCENT", headline: "Food that works for your body.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "NUTRITION AND DIET SERVICES / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Nutrition programmes", signatureSection: "Nutrition programmes", conversion: "booking", imageryKey: "health-clinical" },
  "online-courses": { slug: "online-courses", label: "Online courses and training", family: "education-learning", accent: "ACCENT", headline: "Skills you can use right away.", subhead: "Compare programmes, curriculum and outcomes, then enquire about enrolment.", cta: "Explore programmes", eyebrow: "ONLINE COURSES AND TRAINING / PROGRAMMES / CURRICULUM / ENROLMENT", signature: "Courses and outcomes", signatureSection: "Courses and outcomes", conversion: "enrolment", imageryKey: "education-learning" },
  "optometry": { slug: "optometry", label: "Opticians and eye care", family: "health-clinical", accent: "ACCENT", headline: "See clearly, choose confidently.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "OPTICIANS AND EYE CARE / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Eye care services", signatureSection: "Eye care services", conversion: "booking", imageryKey: "health-clinical" },
  "pest-control": { slug: "pest-control", label: "Pest control services", family: "home-trade", accent: "ACCENT", headline: "A safer space, without pests.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "PEST CONTROL SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Treatment plans", signatureSection: "Treatment plans", conversion: "quote", imageryKey: "home-trade" },
  "pet-grooming": { slug: "pet-grooming", label: "Pet grooming and boarding", family: "community-local", accent: "ACCENT", headline: "Care for the ones who wait for you.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "PET GROOMING AND BOARDING / PEOPLE / PLACE / CONTACT", signature: "Grooming and boarding", signatureSection: "Grooming and boarding", conversion: "booking", imageryKey: "community-local" },
  "pets": { slug: "pets", label: "Pet services", family: "community-local", accent: "ACCENT", headline: "Happy pets, confident owners.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "PET SERVICES / PEOPLE / PLACE / CONTACT", signature: "Pet services", signatureSection: "Pet services", conversion: "booking", imageryKey: "community-local" },
  "physiotherapy": { slug: "physiotherapy", label: "Physiotherapy and rehabilitation", family: "health-clinical", accent: "ACCENT", headline: "Move better, with the right support.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "PHYSIOTHERAPY AND REHABILITATION / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Rehabilitation services", signatureSection: "Rehabilitation services", conversion: "booking", imageryKey: "health-clinical" },
  "plumbing": { slug: "plumbing", label: "Plumbing services", family: "home-trade", accent: "ACCENT", headline: "Plumbing done properly.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "PLUMBING SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Plumbing services", signatureSection: "Plumbing services", conversion: "quote", imageryKey: "home-trade" },
  "qa-test-industry-renamed": { slug: "qa-test-industry-renamed", label: "QA Test Industry", family: "community-local", accent: "ACCENT", headline: "A clear test of the system.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "QA TEST INDUSTRY / PEOPLE / PLACE / CONTACT", signature: "Test services", signatureSection: "Test services", conversion: "enquiry", imageryKey: "community-local" },
  "recruitment": { slug: "recruitment", label: "Recruitment and staffing", family: "professional-trust", accent: "ACCENT", headline: "The right people, in the right place.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "RECRUITMENT AND STAFFING / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Roles and hiring", signatureSection: "Roles and hiring", conversion: "enquiry", imageryKey: "professional-trust" },
  "religious": { slug: "religious", label: "Religious organisations", family: "community-local", accent: "ACCENT", headline: "A place to belong.", subhead: "See what is available, meet the people behind it and find the easiest way to get in touch.", cta: "Get in touch", eyebrow: "RELIGIOUS ORGANISATIONS / PEOPLE / PLACE / CONTACT", signature: "Services and community", signatureSection: "Services and community", conversion: "enquiry", imageryKey: "community-local" },
  "renewable-energy": { slug: "renewable-energy", label: "Renewable energy services", family: "home-trade", accent: "ACCENT", headline: "Clean energy, clearly explained.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "RENEWABLE ENERGY SERVICES / SCOPE / QUOTES / COVERAGE", signature: "Energy systems", signatureSection: "Energy systems", conversion: "quote", imageryKey: "home-trade" },
  "repair": { slug: "repair", label: "Repair and maintenance", family: "home-trade", accent: "ACCENT", headline: "Repairs that last.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "REPAIR AND MAINTENANCE / SCOPE / QUOTES / COVERAGE", signature: "Repair services", signatureSection: "Repair services", conversion: "quote", imageryKey: "home-trade" },
  "salon": { slug: "salon", label: "Barbershops and salons", family: "beauty-ritual", accent: "ACCENT", headline: "A considered appointment, from start to finish.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "BARBERSHOPS AND SALONS / TREATMENTS / PRODUCTS / AFTERCARE", signature: "Services and stylists", signatureSection: "Services and stylists", conversion: "booking", imageryKey: "beauty-ritual" },
  "security-services": { slug: "security-services", label: "Security services", family: "professional-trust", accent: "ACCENT", headline: "Protection you can plan around.", subhead: "Explore expertise, selected work and a straightforward way to start a conversation.", cta: "Start a conversation", eyebrow: "SECURITY SERVICES / EXPERTISE / OUTCOMES / CONSULTATION", signature: "Security services", signatureSection: "Security services", conversion: "quote", imageryKey: "professional-trust" },
  "spa-wellness": { slug: "spa-wellness", label: "Spas and wellness retreats", family: "beauty-ritual", accent: "ACCENT", headline: "Time set aside for you.", subhead: "Explore treatments, products and aftercare, with a clear way to book or ask a question.", cta: "Book a treatment", eyebrow: "SPAS AND WELLNESS RETREATS / TREATMENTS / PRODUCTS / AFTERCARE", signature: "Treatments and retreats", signatureSection: "Treatments and retreats", conversion: "booking", imageryKey: "beauty-ritual" },
  "sports": { slug: "sports", label: "Sports and recreation", family: "health-clinical", accent: "ACCENT", headline: "Play more. Train better.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "SPORTS AND RECREATION / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Programmes and facilities", signatureSection: "Programmes and facilities", conversion: "booking", imageryKey: "health-clinical" },
  "tailoring": { slug: "tailoring", label: "Tailoring and fashion alterations", family: "fashion-editorial", accent: "ACCENT", headline: "A fit that feels like yours.", subhead: "Explore collections, fabric and fit details, and a simple way to shop the pieces that feel like you.", cta: "Shop the collection", eyebrow: "TAILORING AND FASHION ALTERATIONS / COLLECTIONS / STORIES / FIT", signature: "Alterations and fit", signatureSection: "Alterations and fit", conversion: "enquiry", imageryKey: "fashion-editorial" },
  "tattoo-piercing": { slug: "tattoo-piercing", label: "Tattoo and piercing studios", family: "creative-portfolio", accent: "ACCENT", headline: "Work that stays with you.", subhead: "Explore selected work, the approach behind it and a practical way to start a project.", cta: "View selected work", eyebrow: "TATTOO AND PIERCING STUDIOS / WORK / PROCESS / ENQUIRIES", signature: "Artists and work", signatureSection: "Artists and work", conversion: "booking", imageryKey: "creative-portfolio" },
  "travel": { slug: "travel", label: "Travel and tourism", family: "hospitality-stay", accent: "ACCENT", headline: "Go further, with less friction.", subhead: "Explore rooms, amenities and local experiences, then check availability for your stay.", cta: "Check availability", eyebrow: "TRAVEL AND TOURISM / ROOMS / AMENITIES / AVAILABILITY", signature: "Trips and stays", signatureSection: "Trips and stays", conversion: "reservation", imageryKey: "hospitality-stay" },
  "veterinary": { slug: "veterinary", label: "Veterinary clinics", family: "health-clinical", accent: "ACCENT", headline: "Care for every animal in the family.", subhead: "Explore services, practitioners and appointment options, with clear next steps.", cta: "Book an appointment", eyebrow: "VETERINARY CLINICS / CARE / PRACTITIONERS / APPOINTMENTS", signature: "Animal care", signatureSection: "Animal care", conversion: "booking", imageryKey: "health-clinical" },
  "waste-management": { slug: "waste-management", label: "Waste management and recycling", family: "home-trade", accent: "ACCENT", headline: "Waste handled responsibly.", subhead: "Explore services, project scope and coverage, then request a quote.", cta: "Request a quote", eyebrow: "WASTE MANAGEMENT AND RECYCLING / SCOPE / QUOTES / COVERAGE", signature: "Collection and recycling", signatureSection: "Collection and recycling", conversion: "quote", imageryKey: "home-trade" },
};

export const INDUSTRY_ART_DIRECTION_SLUGS = Object.keys(INDUSTRY_ART_DIRECTION);

export function getIndustryArtDirection(slug: string | null | undefined, group?: string | null): IndustryArtDirection {
  const known = slug ? INDUSTRY_ART_DIRECTION[slug] : undefined;
  if (known) return {
    ...known,
    accent: getIndustryAccent(known.slug, group || "Commerce"),
    imageryKey: imageryKeyForIndustry(known.slug, known.imageryKey),
  };
  const family: IndustryFamily = group === "Food & hospitality" ? "food-menu" : group === "Services" ? "health-clinical" : group === "Property & mobility" ? "property-search" : group === "Creative & professional" ? "professional-trust" : "community-local";
  const label = slug ? slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) : "Business";
  return { slug: slug || "unknown", label, family, accent: getIndustryAccent(slug || "", group || "Commerce"), headline: `${label} with a clearer point of view.`, subhead: "Explore the offer, the details and the easiest next step.", cta: "Get in touch", eyebrow: `${label.toUpperCase()} / MADE FOR YOUR BUSINESS`, signature: "local welcome", signatureSection: "What we offer", conversion: "enquiry", imageryKey: FAMILY_ART_DIRECTION[family].imageryKey };
}

export const DESIGN_RECIPE_INDEX: Record<string, number> = {
  "editorial-luxe": 0,
  "catalogue-first": 1,
  "street-culture": 2,
  "minimal-boutique": 3,
  "lookbook": 4,
  "booking-studio": 5,
  "portfolio-masonry": 6,
  "local-trust": 7,
  "b2b-trade": 8,
  "structured-listings": 9,
  "alt-category-index": 10,
  "alt-drop-campaign": 11,
  "alt-quick-order": 12,
  "alt-service-menu": 13,
  "alt-team-practice": 14,
  "alt-property-finder": 15,
  "alt-availability": 16,
  "alt-wholesale-quote": 17,
  "alt-case-study": 18,
  "alt-local-guide": 19,
};

export const COMMON_SECTION_EXTRAS = [
  "The next step", "Visit us", "Customer notes", "The details", "Our approach", "What to expect",
  "Opening hours", "Location", "Meet the team", "Selected work", "The process", "Get in touch",
];

export function sectionNamesForDesign(design: ResolvedIndustryDesign, count: number): string[] {
  const family = FAMILY_ART_DIRECTION[design.artFamily];
  const library = [design.artDirection.signatureSection, ...family.sectionLibrary, ...COMMON_SECTION_EXTRAS];
  const offset = Math.max(0, DESIGN_RECIPE_INDEX[design.key] ?? 0);
  return Array.from({ length: Math.max(0, count) }, (_, index) => library[(offset + index) % library.length]);
}

export function resolveIndustryDesign(key: string | null | undefined, industrySlug: string | null | undefined, group?: string | null): ResolvedIndustryDesign {
  const base = DESIGN_RECIPES[key || ""] || DESIGN_RECIPES["editorial-luxe"];
  const art = getIndustryArtDirection(industrySlug, group);
  const family = FAMILY_ART_DIRECTION[art.family];
  const next: DesignRecipe = {
    ...base,
    hero: family.heroMap[base.hero] ?? base.hero,
    content: family.contentMap[base.content] ?? base.content,
    story: family.storyMap[base.story] ?? base.story,
    nav: family.navMap[base.nav] ?? base.nav,
    type: family.type,
    surface: family.surface,
    density: family.density,
    motion: family.motion,
  };
  return { ...next, artDirection: art, artFamily: art.family, artSignature: `${art.family}:${art.signature}`, conversion: art.conversion };
}

export function industryCopyFor(slug: string | null | undefined, group?: string | null) {
  const art = getIndustryArtDirection(slug, group);
  return { title: art.headline, subtitle: art.subhead, action: art.cta, eyebrow: art.eyebrow };
}
