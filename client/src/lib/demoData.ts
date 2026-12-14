export type PlanId = "FREE" | "STARTER" | "GROWTH" | "PRO" | "BUSINESS";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  accent: string;
  status: "In stock" | "Low stock" | "Out of stock";
  sku: string;
};

export type DemoOrder = {
  id: string;
  customer: string;
  item: string;
  amount: number;
  status: "Paid" | "Processing" | "Delivered" | "Cancelled";
  time: string;
  channel: "Storefront" | "WhatsApp" | "Instagram";
};

export const demoProducts: Product[] = [
  { id: "sm-001", name: "Atlas Runner — Onyx", category: "Sneakers", price: 68500, stock: 18, image: "/assets/solemate-sneaker.webp", accent: "#eadfce", status: "In stock", sku: "SM-ATR-ONYX" },
  { id: "sm-002", name: "SoleMate Weekender", category: "Bags", price: 42000, stock: 7, image: "/assets/loom-editorial.jpg", accent: "#dfe9e2", status: "Low stock", sku: "SM-WKD-001" },
  { id: "sm-003", name: "Cloud Court — Bone", category: "Sneakers", price: 61000, stock: 24, image: "/assets/solemate-sneaker.webp", accent: "#efe9e2", status: "In stock", sku: "SM-CLC-BONE" },
  { id: "sm-004", name: "Transit Sock Pack", category: "Accessories", price: 9500, stock: 2, image: "/assets/solemate-sneaker.webp", accent: "#e7e3df", status: "Low stock", sku: "SM-TSP-003" },
];

export const plans: Array<{
  id: PlanId;
  price: string;
  numericPrice: number;
  description: string;
  accent: string;
  features: string[];
  limit: string;
}> = [
  { id: "FREE", price: "₦0", numericPrice: 0, description: "For getting your first storefront moving.", accent: "#f4f1eb", features: ["15 products", "Platform subdomain", "Basic storefront", "Basic order management"], limit: "15 products" },
  { id: "STARTER", price: "₦9,500", numericPrice: 9500, description: "The calm operating system for growing shops.", accent: "#e8efe9", features: ["100 products", "Inventory + orders", "Basic analytics", "More customization"], limit: "100 products" },
  { id: "GROWTH", price: "₦19,500", numericPrice: 19500, description: "More control, more context, more room to sell.", accent: "#e9e2d9", features: ["250 products", "Custom domain", "Advanced analytics", "WhatsApp add-on ready"], limit: "250 products" },
  { id: "PRO", price: "₦39,500", numericPrice: 39500, description: "For teams that want automation without chaos.", accent: "#dfe8e4", features: ["Fair-use products", "Staff management", "Automation", "Priority support"], limit: "Fair use" },
  { id: "BUSINESS", price: "₦85,000", numericPrice: 85000, description: "Multi-location commerce, built for scale.", accent: "#dfe4ea", features: ["Multiple locations", "Advanced permissions", "Higher usage limits", "Priority assistance"], limit: "Custom" },
];

export const initialOrders: DemoOrder[] = [
  { id: "NS-1048", customer: "Adaeze Okafor", item: "Atlas Runner — Onyx", amount: 68500, status: "Paid", time: "12 min ago", channel: "Storefront" },
  { id: "NS-1047", customer: "Femi Adebayo", item: "SoleMate Weekender", amount: 42000, status: "Processing", time: "48 min ago", channel: "WhatsApp" },
  { id: "NS-1046", customer: "Tomiwa Bello", item: "Cloud Court — Bone", amount: 61000, status: "Delivered", time: "Yesterday", channel: "Instagram" },
  { id: "NS-1045", customer: "Chioma Nwosu", item: "Transit Sock Pack", amount: 9500, status: "Delivered", time: "Yesterday", channel: "Storefront" },
];

export const formatNaira = (value: number) => `₦${value.toLocaleString("en-NG")}`;

export function readPlan(): PlanId {
  if (typeof window === "undefined") return "GROWTH";
  return (localStorage.getItem("naijashop-plan") as PlanId) || "GROWTH";
}

export function savePlan(plan: PlanId) {
  localStorage.setItem("naijashop-plan", plan);
  window.dispatchEvent(new Event("naijashop-state"));
}

export function readOrders(): DemoOrder[] {
  if (typeof window === "undefined") return initialOrders;
  try {
    const stored = localStorage.getItem("naijashop-orders");
    return stored ? JSON.parse(stored) : initialOrders;
  } catch {
    return initialOrders;
  }
}

export function saveOrders(orders: DemoOrder[]) {
  localStorage.setItem("naijashop-orders", JSON.stringify(orders));
  window.dispatchEvent(new Event("naijashop-state"));
}

export function addDemoOrder(customer = "New storefront customer", product = demoProducts[0]) {
  const order: DemoOrder = {
    id: `NS-${1050 + readOrders().length}`,
    customer,
    item: product.name,
    amount: product.price,
    status: "Paid",
    time: "Just now",
    channel: "Storefront",
  };
  saveOrders([order, ...readOrders()]);
  return order;
}

export const assistantReplies: Record<string, string> = {
  revenue: "You’ve recorded ₦1,181,000 in revenue this month. That’s up 18.4% from the same period last month.",
  low: "Two products need attention: Transit Sock Pack (2 left) and SoleMate Weekender (7 left). I can draft a restock list, but I won’t change inventory without your confirmation.",
  best: "Atlas Runner — Onyx is leading with 34 units sold, followed by Cloud Court — Bone with 21 units.",
  delivery: "3 orders are still in motion: NS-1048 is paid, NS-1047 is processing, and one delivery handover is waiting for a rider.",
};

export function askAssistant(question: string) {
  const q = question.toLowerCase();
  if (q.includes("low") || q.includes("stock")) return assistantReplies.low;
  if (q.includes("best") || q.includes("selling")) return assistantReplies.best;
  if (q.includes("deliver") || q.includes("order")) return assistantReplies.delivery;
  if (q.includes("sell") || q.includes("revenue") || q.includes("today")) return assistantReplies.revenue;
  return "I’m looking at SoleMate’s products, orders and policies. Try asking about today’s sales, low stock, best-selling products or undelivered orders.";
}

export type Industry = {
  id: string;
  name: string;
  group: "Commerce" | "Food & hospitality" | "Services" | "Property & mobility" | "Creative & professional";
  subcategories: string[];
  modules: string[];
};

export const industries: Industry[] = [
  { id: "fashion", name: "Fashion and clothing", group: "Commerce", subcategories: ["Ready-to-wear", "Traditional fashion", "Streetwear", "Designer collections"], modules: ["Collections", "Lookbook", "Product variants"] },
  { id: "footwear", name: "Footwear and shoe stores", group: "Commerce", subcategories: ["Sneakers", "Luxury shoes", "Sandals", "Custom footwear"], modules: ["Size guide", "Product variants", "Inventory"] },
  { id: "beauty", name: "Beauty and skincare", group: "Commerce", subcategories: ["Skincare", "Cosmetics", "Beauty retail", "Wellness products"], modules: ["Product routines", "Inventory", "Subscriptions"] },
  { id: "salon", name: "Hair salons and barbershops", group: "Services", subcategories: ["Luxury salon", "Barbershop", "Natural hair", "Nail studio"], modules: ["Appointments", "Staff availability", "Service menu"] },
  { id: "makeup", name: "Makeup artists and beauty studios", group: "Services", subcategories: ["Bridal makeup", "Editorial makeup", "Beauty studio", "Mobile artist"], modules: ["Bookings", "Service packages", "Client notes"] },
  { id: "restaurant", name: "Restaurants and food businesses", group: "Food & hospitality", subcategories: ["Casual restaurant", "Fine dining", "Nigerian cuisine", "Food delivery"], modules: ["Menu", "Table reservations", "Pickup and delivery"] },
  { id: "bakery", name: "Bakeries and confectioneries", group: "Food & hospitality", subcategories: ["Cakes", "Pastries", "Desserts", "Bread bakery"], modules: ["Pre-orders", "Menu add-ons", "Pickup windows"] },
  { id: "catering", name: "Catering businesses", group: "Food & hospitality", subcategories: ["Corporate catering", "Event catering", "Private chef", "Meal prep"], modules: ["Event enquiries", "Quotes", "Menu packages"] },
  { id: "grocery", name: "Grocery stores and supermarkets", group: "Commerce", subcategories: ["Supermarket", "Organic grocery", "Specialty foods", "Convenience store"], modules: ["Inventory", "Delivery zones", "Repeat orders"] },
  { id: "electronics", name: "Electronics and gadgets", group: "Commerce", subcategories: ["Consumer electronics", "Smart home", "Computers", "Gaming"], modules: ["Product specs", "Warranty records", "Inventory"] },
  { id: "phones", name: "Phones and accessories", group: "Commerce", subcategories: ["Phone retail", "Accessories", "Repairs", "Refurbished devices"], modules: ["Device variants", "Repairs", "Warranty"] },
  { id: "furniture", name: "Furniture and home decor", group: "Commerce", subcategories: ["Furniture studio", "Home decor", "Custom pieces", "Lighting"], modules: ["Collections", "Quotations", "Delivery planning"] },
  { id: "interior", name: "Interior design", group: "Creative & professional", subcategories: ["Residential design", "Commercial design", "Styling", "Architecture"], modules: ["Projects", "Client enquiries", "Quotes"] },
  { id: "real-estate", name: "Real estate and property management", group: "Property & mobility", subcategories: ["Luxury property", "Rental agency", "Property developer", "Commercial property"], modules: ["Property listings", "Viewings", "Agent management"] },
  { id: "hotel", name: "Hotels and hospitality", group: "Food & hospitality", subcategories: ["Boutique hotel", "Hotel", "Guest house", "Resort"], modules: ["Rooms", "Availability", "Reservations"] },
  { id: "travel", name: "Travel and tourism", group: "Services", subcategories: ["Travel agency", "Tours", "Corporate travel", "Destination management"], modules: ["Trip packages", "Enquiries", "Booking calendar"] },
  { id: "events", name: "Events and event planning", group: "Services", subcategories: ["Wedding planning", "Corporate events", "Decor", "Venue"], modules: ["Event enquiries", "Packages", "Client pipeline"] },
  { id: "education", name: "Education and training", group: "Services", subcategories: ["Tutoring", "Online courses", "Training centre", "Coaching"], modules: ["Courses", "Enrolments", "Schedules"] },
  { id: "fitness", name: "Fitness and gyms", group: "Services", subcategories: ["Gym", "Personal training", "Yoga", "Wellness studio"], modules: ["Classes", "Memberships", "Trainer schedules"] },
  { id: "healthcare", name: "Healthcare and wellness services", group: "Services", subcategories: ["Clinic", "Therapy", "Wellness", "Nutrition"], modules: ["Appointments", "Practitioners", "Client records"] },
  { id: "pharmacy", name: "Pharmacies and health retail", group: "Commerce", subcategories: ["Pharmacy", "Health retail", "Supplements", "Medical supplies"], modules: ["Inventory", "Prescriptions", "Delivery"] },
  { id: "automotive", name: "Automotive sales and repairs", group: "Property & mobility", subcategories: ["Car sales", "Auto repairs", "Parts", "Detailing"], modules: ["Vehicles", "Service bookings", "Quotes"] },
  { id: "construction", name: "Building materials and construction", group: "Commerce", subcategories: ["Building supplies", "Contractor", "Hardware", "Construction company"], modules: ["Quotations", "Materials", "Projects"] },
  { id: "agriculture", name: "Agriculture and agro-businesses", group: "Commerce", subcategories: ["Farm produce", "Agricultural inputs", "Livestock", "Food processing"], modules: ["Product lots", "Inventory", "Wholesale orders"] },
  { id: "logistics", name: "Logistics and delivery", group: "Property & mobility", subcategories: ["Courier", "Fleet", "Dispatch", "Freight"], modules: ["Shipments", "Drivers", "Delivery tracking"] },
  { id: "cleaning", name: "Cleaning and home services", group: "Services", subcategories: ["Home cleaning", "Office cleaning", "Pest control", "Maintenance"], modules: ["Bookings", "Service areas", "Staff schedules"] },
  { id: "photography", name: "Photography and creative studios", group: "Creative & professional", subcategories: ["Photography", "Videography", "Creative studio", "Production"], modules: ["Projects", "Bookings", "Client galleries"] },
  { id: "printing", name: "Printing and publishing", group: "Creative & professional", subcategories: ["Commercial printing", "Publishing", "Signage", "Packaging"], modules: ["Quotes", "Orders", "Production status"] },
  { id: "jewelry", name: "Jewelry and accessories", group: "Commerce", subcategories: ["Fine jewelry", "Fashion jewelry", "Watches", "Accessories"], modules: ["Collections", "Variants", "Custom orders"] },
  { id: "general-retail", name: "General retail and wholesale", group: "Commerce", subcategories: ["General store", "Wholesale", "Distributor", "Market trader"], modules: ["Inventory", "Wholesale pricing", "Orders"] },
  { id: "consulting", name: "Professional and consulting services", group: "Creative & professional", subcategories: ["Consulting", "Agency", "Legal", "Accounting"], modules: ["Clients", "Quotes and invoices", "Appointments"] },
  { id: "rentals", name: "Equipment and vehicle rentals", group: "Property & mobility", subcategories: ["Equipment hire", "Car rental", "Party rentals", "Tools"], modules: ["Availability", "Reservations", "Asset tracking"] },
  { id: "pets", name: "Pet services and pet stores", group: "Services", subcategories: ["Pet store", "Grooming", "Boarding", "Veterinary"], modules: ["Bookings", "Pet profiles", "Inventory"] },
  { id: "digital", name: "Digital products and online services", group: "Creative & professional", subcategories: ["Digital downloads", "SaaS", "Membership", "Online services"], modules: ["Digital delivery", "Subscriptions", "Access management"] },
  { id: "other", name: "Other business", group: "Creative & professional", subcategories: ["Other business type", "Mixed business", "New category"], modules: ["Products", "Services", "Enquiries"] },
];

const templateStyles = [
  ["Editorial", "Large type, art-directed hero and a story-led homepage."],
  ["Minimal", "Quiet whitespace, focused navigation and a conversion-first grid."],
  ["Studio", "A polished portfolio system with project-led sections."],
  ["Commerce", "High-intent product discovery with clear categories and offers."],
  ["Collection", "A modular collection landing page built for seasonal drops."],
  ["Journal", "Content-rich layout for education, stories and repeat visits."],
  ["Marketplace", "Dense catalogue structure for broad inventory and search."],
  ["Atelier", "Premium, tactile presentation with elevated typography."],
  ["Local", "Warm, approachable structure with trust signals and WhatsApp CTA."],
  ["Bold", "Confident color blocks, punchy sections and strong calls to action."],
] as const;

export type IndustryTemplate = {
  id: string;
  industryId: string;
  industryName: string;
  name: string;
  style: string;
  description: string;
  accent: string;
  layout: string;
  featured: boolean;
};

const templateAccents = ["#292823", "#e8efe9", "#eee3d8", "#e5e9ef", "#f2e8df", "#e8e2ee", "#e7ece8", "#efe6d9", "#e9e0d7", "#ece6dc"];

export const industryTemplates: IndustryTemplate[] = industries.flatMap((industry, industryIndex) =>
  templateStyles.map(([style, description], styleIndex) => ({
    id: `${industry.id}-${style.toLowerCase()}`,
    industryId: industry.id,
    industryName: industry.name,
    name: `${industry.name.split(" ")[0]} ${style}`,
    style,
    description: `${description} Tuned for ${industry.name.toLowerCase()} businesses.`,
    accent: templateAccents[(industryIndex + styleIndex) % templateAccents.length],
    layout: ["split hero", "catalogue grid", "portfolio rail", "conversion funnel", "collection cards", "journal feed", "search-first", "immersive story", "trust-led", "campaign blocks"][styleIndex],
    featured: styleIndex === 0 || (industryIndex % 7 === 0 && styleIndex === 3),
  })),
);

export function getIndustry(id: string | null | undefined) {
  return industries.find(industry => industry.id === id) || industries[0];
}

export function readIndustry() {
  if (typeof window === "undefined") return "footwear";
  return localStorage.getItem("naijashop-industry") || "footwear";
}

export function saveIndustry(id: string) {
  localStorage.setItem("naijashop-industry", id);
  window.dispatchEvent(new Event("naijashop-state"));
}
