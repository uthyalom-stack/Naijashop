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

export function readProducts(): Product[] {
  return readStored<Product[]>("naijashop-products", demoProducts);
}

export function saveProducts(products: Product[]) {
  writeStored("naijashop-products", products);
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

const coreIndustries: Industry[] = [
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

const additionalIndustryNames: Array<[string, Industry["group"], string[], string[]]> = [
  ["womens-fashion", "Commerce", ["Modest wear", "Bridal", "Occasionwear"], ["Collections", "Variants", "Lookbook"]],
  ["mens-fashion", "Commerce", ["Menswear", "Suits", "Casualwear"], ["Collections", "Sizing", "Inventory"]],
  ["childrens-fashion", "Commerce", ["Kidswear", "Babywear", "Schoolwear"], ["Collections", "Sizing", "Inventory"]],
  ["modest-fashion", "Commerce", ["Hijabs", "Abayas", "Modest essentials"], ["Collections", "Variants", "Delivery"]],
  ["vintage-fashion", "Commerce", ["Vintage clothing", "Thrift", "Archive pieces"], ["Collections", "Condition notes", "Orders"]],
  ["sportswear", "Commerce", ["Activewear", "Teamwear", "Outdoor gear"], ["Collections", "Size guide", "Inventory"]],
  ["lingerie", "Commerce", ["Lingerie", "Sleepwear", "Intimates"], ["Collections", "Sizing", "Discreet delivery"]],
  ["mens-grooming", "Services", ["Barber", "Beard care", "Grooming lounge"], ["Appointments", "Staff availability", "Service menu"]],
  ["nail-studios", "Services", ["Nail bar", "Nail art", "Manicure"], ["Appointments", "Staff availability", "Service menu"]],
  ["spa-wellness", "Services", ["Day spa", "Massage", "Wellness retreat"], ["Appointments", "Packages", "Staff availability"]],
  ["lash-brow", "Services", ["Lashes", "Brows", "Beauty treatments"], ["Appointments", "Service menu", "Client notes"]],
  ["natural-hair", "Services", ["Locs", "Braids", "Natural hair"], ["Appointments", "Service menu", "Staff availability"]],
  ["perfumery", "Commerce", ["Fragrance", "Perfume oils", "Home scent"], ["Collections", "Product routines", "Inventory"]],
  ["mens-accessories", "Commerce", ["Belts", "Wallets", "Mens accessories"], ["Collections", "Variants", "Inventory"]],
  ["watches", "Commerce", ["Luxury watches", "Smart watches", "Watch repair"], ["Collections", "Warranty records", "Enquiries"]],
  ["opticians", "Services", ["Eyewear", "Eye tests", "Prescription frames"], ["Appointments", "Product variants", "Client records"]],
  ["organic-food", "Food & hospitality", ["Organic produce", "Health foods", "Pantry"], ["Inventory", "Delivery zones", "Repeat orders"]],
  ["meal-prep", "Food & hospitality", ["Weekly meals", "Corporate meals", "Diet plans"], ["Menus", "Subscriptions", "Delivery zones"]],
  ["food-trucks", "Food & hospitality", ["Street food", "Pop-ups", "Mobile kitchen"], ["Menu", "Location updates", "Pickup orders"]],
  ["coffee-shops", "Food & hospitality", ["Coffee", "Cafe", "Specialty drinks"], ["Menu", "Pickup and delivery", "Loyalty"]],
  ["bars-lounges", "Food & hospitality", ["Cocktail bar", "Lounge", "Nightlife"], ["Menu", "Reservations", "Events"]],
  ["ice-cream", "Food & hospitality", ["Gelato", "Ice cream", "Desserts"], ["Menu", "Pickup windows", "Delivery"]],
  ["butchers", "Food & hospitality", ["Butcher shop", "Meat boxes", "Protein delivery"], ["Inventory", "Subscriptions", "Delivery"]],
  ["seafood", "Food & hospitality", ["Fresh seafood", "Frozen foods", "Wholesale seafood"], ["Inventory", "Delivery zones", "Wholesale orders"]],
  ["wineries-drinks", "Food & hospitality", ["Wine", "Non-alcoholic drinks", "Beverage gifts"], ["Collections", "Age gate", "Delivery"]],
  ["guesthouses", "Food & hospitality", ["Guest house", "Short stay", "Serviced rooms"], ["Rooms", "Availability", "Reservations"]],
  ["shortlet-apartments", "Property & mobility", ["Shortlets", "Serviced apartments", "Holiday lets"], ["Listings", "Availability", "Reservations"]],
  ["commercial-property", "Property & mobility", ["Offices", "Retail spaces", "Warehouses"], ["Listings", "Viewings", "Enquiries"]],
  ["land-sales", "Property & mobility", ["Land", "Plots", "Estate schemes"], ["Listings", "Site visits", "Enquiries"]],
  ["property-valuation", "Property & mobility", ["Valuation", "Surveying", "Advisory"], ["Enquiries", "Appointments", "Reports"]],
  ["facility-management", "Services", ["Facilities", "Building operations", "Maintenance"], ["Work orders", "Staff schedules", "Clients"]],
  ["quantity-surveyors", "Creative & professional", ["Cost planning", "Bills of quantities", "Tendering"], ["Projects", "Quotes", "Documents"]],
  ["architects", "Creative & professional", ["Architecture", "Masterplanning", "Design studio"], ["Projects", "Portfolios", "Enquiries"]],
  ["engineers", "Creative & professional", ["Civil", "Mechanical", "Electrical"], ["Projects", "Services", "Quotes"]],
  ["solar-energy", "Commerce", ["Solar systems", "Inverters", "Installations"], ["Products", "Quotes", "Installations"]],
  ["security-services", "Services", ["Guarding", "CCTV", "Security consulting"], ["Services", "Quotes", "Enquiries"]],
  ["water-treatment", "Commerce", ["Water systems", "Boreholes", "Filtration"], ["Products", "Installations", "Quotes"]],
  ["internet-providers", "Services", ["Broadband", "Enterprise internet", "Hotspots"], ["Plans", "Coverage map", "Support"]],
  ["software-companies", "Creative & professional", ["SaaS", "Apps", "Enterprise software"], ["Products", "Pricing", "Demos"]],
  ["cybersecurity", "Creative & professional", ["Security audits", "Managed security", "Training"], ["Services", "Reports", "Enquiries"]],
  ["it-support", "Services", ["IT support", "Managed services", "Repairs"], ["Tickets", "Service plans", "Appointments"]],
  ["web-development", "Creative & professional", ["Websites", "Web apps", "Engineering"], ["Projects", "Services", "Quotes"]],
  ["social-media-agencies", "Creative & professional", ["Social strategy", "Content", "Influencer campaigns"], ["Services", "Portfolios", "Enquiries"]],
  ["branding-agencies", "Creative & professional", ["Brand identity", "Strategy", "Campaigns"], ["Projects", "Portfolios", "Quotes"]],
  ["marketing-agencies", "Creative & professional", ["Marketing", "Performance", "Communications"], ["Services", "Case studies", "Enquiries"]],
  ["public-relations", "Creative & professional", ["PR", "Media relations", "Corporate comms"], ["Services", "Case studies", "Enquiries"]],
  ["video-production", "Creative & professional", ["Film", "Commercials", "Post production"], ["Portfolio", "Packages", "Enquiries"]],
  ["music-studios", "Creative & professional", ["Recording", "Mixing", "Rehearsals"], ["Bookings", "Packages", "Availability"]],
  ["artists-galleries", "Creative & professional", ["Art gallery", "Artists", "Exhibitions"], ["Collections", "Exhibitions", "Enquiries"]],
  ["crafts-makers", "Commerce", ["Handmade goods", "Crafts", "Artisan gifts"], ["Collections", "Custom orders", "Inventory"]],
  ["ceramics", "Commerce", ["Pottery", "Ceramics", "Homeware"], ["Collections", "Drops", "Custom orders"]],
  ["mattress-bedding", "Commerce", ["Mattresses", "Bedding", "Sleep products"], ["Products", "Size guide", "Delivery"]],
  ["kitchen-design", "Creative & professional", ["Kitchens", "Cabinetry", "Joinery"], ["Projects", "Quotes", "Showroom"]],
  ["building-materials", "Commerce", ["Hardware", "Cement", "Finishes"], ["Inventory", "Wholesale pricing", "Delivery"]],
  ["plumbing-services", "Services", ["Plumbing", "Installations", "Repairs"], ["Bookings", "Service areas", "Quotes"]],
  ["electrical-services", "Services", ["Electrical", "Wiring", "Generators"], ["Bookings", "Service areas", "Quotes"]],
  ["painting-services", "Services", ["Decorating", "Wall finishes", "Commercial painting"], ["Projects", "Quotes", "Bookings"]],
  ["moving-services", "Property & mobility", ["Home moving", "Office moving", "Storage"], ["Quotes", "Bookings", "Delivery tracking"]],
  ["car-rental", "Property & mobility", ["Self-drive", "Chauffeur", "Fleet hire"], ["Vehicles", "Availability", "Reservations"]],
  ["motorcycles", "Property & mobility", ["Motorcycles", "Scooters", "Parts"], ["Listings", "Specifications", "Enquiries"]],
  ["car-dealers", "Property & mobility", ["Used cars", "New cars", "Luxury cars"], ["Vehicle listings", "Specifications", "Enquiries"]],
  ["auto-detailing", "Services", ["Detailing", "Car wash", "Ceramic coating"], ["Bookings", "Packages", "Service areas"]],
  ["driving-schools", "Services", ["Driving lessons", "Defensive driving", "Fleet training"], ["Bookings", "Instructors", "Schedules"]],
  ["courier-services", "Property & mobility", ["Same-day delivery", "Documents", "Parcels"], ["Shipments", "Tracking", "Quotes"]],
  ["cold-chain-logistics", "Property & mobility", ["Cold storage", "Pharma logistics", "Food logistics"], ["Shipments", "Fleet", "Tracking"]],
  ["freight-forwarding", "Property & mobility", ["Import/export", "Air freight", "Sea freight"], ["Shipments", "Quotes", "Documents"]],
  ["bus-transport", "Property & mobility", ["Intercity buses", "Shuttle", "Charter"], ["Routes", "Tickets", "Schedules"]],
  ["car-hire", "Property & mobility", ["Airport transfer", "Executive cars", "Tours"], ["Vehicles", "Reservations", "Drivers"]],
  ["tour-operators", "Services", ["Local tours", "Adventure", "Cultural tours"], ["Packages", "Bookings", "Guides"]],
  ["visa-consultants", "Services", ["Visa support", "Relocation", "Travel documents"], ["Services", "Appointments", "Enquiries"]],
  ["language-schools", "Services", ["Languages", "Exam prep", "Conversation classes"], ["Courses", "Schedules", "Enrolments"]],
  ["preschools", "Services", ["Early years", "Montessori", "Daycare"], ["Programmes", "Admissions", "Schedules"]],
  ["secondary-schools", "Services", ["Secondary school", "Boarding", "College prep"], ["Programmes", "Admissions", "Results"]],
  ["universities", "Services", ["Undergraduate", "Postgraduate", "Research"], ["Programmes", "Admissions", "Departments"]],
  ["vocational-training", "Services", ["Trade skills", "Apprenticeships", "Certification"], ["Courses", "Enrolments", "Schedules"]],
  ["career-coaches", "Services", ["Career coaching", "CV review", "Interview prep"], ["Services", "Bookings", "Resources"]],
  ["doctors", "Services", ["General practice", "Specialists", "Telemedicine"], ["Appointments", "Practitioners", "Patient enquiries"]],
  ["dentists", "Services", ["Dental clinic", "Orthodontics", "Cosmetic dentistry"], ["Appointments", "Services", "Patient enquiries"]],
  ["physiotherapy", "Services", ["Physio", "Rehabilitation", "Sports therapy"], ["Appointments", "Practitioners", "Programs"]],
  ["mental-health", "Services", ["Therapy", "Counselling", "Wellbeing"], ["Appointments", "Practitioners", "Client records"]],
  ["veterinary", "Services", ["Veterinary clinic", "Pet hospital", "Animal care"], ["Appointments", "Pet profiles", "Services"]],
  ["medical-labs", "Services", ["Diagnostics", "Testing", "Health screening"], ["Appointments", "Services", "Results"]],
  ["health-insurance", "Services", ["Health plans", "Corporate cover", "Claims"], ["Plans", "Enquiries", "Resources"]],
  ["microfinance", "Creative & professional", ["Microloans", "Savings", "Agent banking"], ["Products", "Applications", "Support"]],
  ["insurance-brokers", "Creative & professional", ["Insurance", "Risk advisory", "Claims support"], ["Services", "Quotes", "Enquiries"]],
  ["investment-advisors", "Creative & professional", ["Investments", "Wealth planning", "Research"], ["Services", "Resources", "Appointments"]],
  ["tax-advisors", "Creative & professional", ["Tax", "Compliance", "Advisory"], ["Services", "Appointments", "Documents"]],
  ["law-firms", "Creative & professional", ["Corporate law", "Litigation", "Property law"], ["Services", "Practitioners", "Enquiries"]],
  ["notaries", "Creative & professional", ["Notary", "Certification", "Legal documents"], ["Services", "Appointments", "Enquiries"]],
  ["recruitment", "Creative & professional", ["Recruitment", "Executive search", "HR"], ["Jobs", "Candidates", "Enquiries"]],
  ["coworking", "Property & mobility", ["Coworking", "Meeting rooms", "Virtual office"], ["Spaces", "Availability", "Bookings"]],
  ["printing-services", "Creative & professional", ["Digital print", "Large format", "Branded materials"], ["Products", "Quotes", "Orders"]],
  ["book-publishers", "Creative & professional", ["Books", "Publishing", "Editorial"], ["Catalogue", "Submissions", "Orders"]],
  ["bookstores", "Commerce", ["Books", "Stationery", "Educational books"], ["Catalogue", "Inventory", "Delivery"]],
  ["gift-baskets", "Commerce", ["Corporate gifts", "Gift boxes", "Hampers"], ["Collections", "Custom orders", "Delivery"]],
  ["florists", "Commerce", ["Flowers", "Bouquets", "Event flowers"], ["Collections", "Delivery zones", "Orders"]],
  ["wedding-services", "Services", ["Wedding vendors", "Planning", "Decor"], ["Packages", "Enquiries", "Bookings"]],
  ["religious-organisations", "Services", ["Church", "Mosque", "Faith community"], ["Events", "Donations", "Community"]],
  ["nonprofits", "Services", ["Charity", "Foundation", "Community project"], ["Programs", "Donations", "Volunteers"]],
  ["pet-stores", "Commerce", ["Pet supplies", "Food", "Accessories"], ["Inventory", "Subscriptions", "Delivery"]],
  ["laundry", "Services", ["Laundry", "Dry cleaning", "Pickup service"], ["Bookings", "Pickup and delivery", "Orders"]],
  ["tailors", "Services", ["Custom tailoring", "Alterations", "Bridal wear"], ["Appointments", "Measurements", "Quotes"]],
  ["repair-shops", "Services", ["Device repairs", "Home repairs", "Appliance repairs"], ["Bookings", "Job cards", "Quotes"]],
  ["recycling", "Services", ["Recycling", "Waste collection", "Upcycling"], ["Bookings", "Service areas", "Enquiries"]],
  ["water-delivery", "Commerce", ["Bottled water", "Dispenser refill", "Bulk water"], ["Products", "Subscriptions", "Delivery"]],
  ["farmer-markets", "Commerce", ["Farmers market", "Fresh produce", "Local vendors"], ["Products", "Pickup windows", "Vendor profiles"]],
  ["poultry-farms", "Commerce", ["Poultry", "Eggs", "Day-old chicks"], ["Product lots", "Inventory", "Wholesale orders"]],
  ["fish-farms", "Commerce", ["Fish farming", "Fingerlings", "Fresh fish"], ["Product lots", "Inventory", "Wholesale orders"]],
  ["agro-inputs", "Commerce", ["Seeds", "Fertilizer", "Farm equipment"], ["Products", "Inventory", "Wholesale pricing"]],
  ["distributors", "Commerce", ["FMCG", "Wholesale", "Regional distribution"], ["Inventory", "Wholesale pricing", "Orders"]],
  ["importers", "Commerce", ["Import trade", "Consumer goods", "Sourcing"], ["Catalogue", "Quotes", "Orders"]],
  ["exporters", "Commerce", ["Export goods", "Produce export", "Trade"], ["Catalogue", "Quotes", "Documents"]],
  ["marketplaces", "Commerce", ["Multi-vendor", "Local marketplace", "Niche marketplace"], ["Products", "Vendors", "Orders"]],
];

const additionalIndustries: Industry[] = additionalIndustryNames.map(([id, group, subcategories, modules]) => ({ id, name: id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" "), group, subcategories, modules }));

export const industries: Industry[] = [...coreIndustries, ...additionalIndustries];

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
  layoutType: string;
  supportedFeatures: string[];
  access: "Free" | "Premium";
  plans: PlanId[];
  version: number;
  featured: boolean;
  previewImage: string;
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
    layoutType: ["Image-led", "Catalogue-first", "Content-focused", "Booking-focused", "Grid-based", "Multi-page", "Product-focused", "Editorial", "Service-focused", "Single-page"][styleIndex],
    supportedFeatures: [...industry.modules, ...(styleIndex % 2 === 0 ? ["Contact forms"] : ["WhatsApp CTA"]), ...(industry.group === "Commerce" ? ["Products", "Cart", "Demo checkout"] : ["Enquiries", "Lead capture"])],
    access: styleIndex >= 6 ? "Premium" : "Free",
    plans: styleIndex >= 6 ? ["GROWTH", "PRO", "BUSINESS"] : ["FREE", "STARTER", "GROWTH", "PRO", "BUSINESS"],
    version: 1,
    featured: styleIndex === 0 || (industryIndex % 7 === 0 && styleIndex === 3),
    previewImage: industry.group === "Commerce" ? "/assets/solemate-sneaker.webp" : industry.group === "Creative & professional" ? "/assets/loom-editorial.jpg" : "/assets/nuru-skincare.jpeg",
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

const DEMO_STORAGE_VERSION = 2;

function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { version?: number; value?: T } | T;
    if (typeof parsed === "object" && parsed !== null && "value" in parsed) return (parsed as { value: T }).value;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeStored<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify({ version: DEMO_STORAGE_VERSION, value }));
  window.dispatchEvent(new Event("naijashop-state"));
}

export type DemoBusinessProfile = {
  name: string;
  email: string;
  businessType: string;
  setupPath: "self" | "assisted";
};

export type BuilderDraft = {
  template: string;
  status: "DRAFT" | "PREVIEW" | "PUBLISHED";
  device: "desktop" | "tablet" | "mobile";
  sections: Array<{ id: string; name: string; visible: boolean }>;
  heroTitle?: string;
  heroSubtitle?: string;
  ctaLabel?: string;
  primaryColor?: string;
  accentColor?: string;
  fontFamily?: "serif" | "sans" | "display";
  heroLayout?: "split" | "center" | "image";
  showAnnouncement?: boolean;
  logoUrl?: string;
  faviconUrl?: string;
  brandDescription?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks?: string;
  heroImageUrl?: string;
  sectionImageStory?: string;
  sectionImageProduct?: string;
  sectionImageDetail?: string;
  galleryImages?: string;
  imageFocalPoint?: string;
  announcement?: string;
  aboutTitle?: string;
  aboutBody?: string;
  footerNote?: string;
  navigationLinks?: string;
  pages?: string;
  updatedAt: string;
};

export type DemoWhatsAppMessage = {
  id: string;
  conversation: string;
  role: "customer" | "assistant" | "human";
  text: string;
  time: string;
};

export function readFavourites() {
  return readStored<string[]>("naijashop-favourites", []);
}

export function saveFavourites(favourites: string[]) {
  writeStored("naijashop-favourites", favourites);
}

export function readBusinessProfile(): DemoBusinessProfile {
  return readStored<DemoBusinessProfile>("naijashop-business-profile", {
    name: "SoleMate",
    email: "owner@solemate.demo",
    businessType: "Footwear",
    setupPath: "self",
  });
}

export function saveBusinessProfile(profile: DemoBusinessProfile) {
  writeStored("naijashop-business-profile", profile);
}

export function readBuilderDraft(): BuilderDraft {
  return readStored<BuilderDraft>("naijashop-builder-draft", {
    template: "Footwear / Atelier",
    status: "PUBLISHED",
    device: "desktop",
    sections: [
      { id: "hero", name: "Hero / featured collection", visible: true },
      { id: "products", name: "Latest products", visible: true },
      { id: "story", name: "Brand story", visible: true },
      { id: "trust", name: "Trust and delivery notes", visible: true },
    ],
    brandDescription: "Thoughtfully made footwear for full days and the in-between.",
    announcement: "Free delivery on qualifying orders",
    navigationLinks: "Discover|#preview-collections\nOur story|#preview-story\nContact|#preview-contact",
    pages: "Home|The main storefront|true\nAbout|The story behind the business|true\nContact|Ways to get in touch|true",
    imageFocalPoint: "50% 50%",
    socialLinks: "Instagram|https://instagram.com\nWhatsApp|https://wa.me/2348000000000",
    updatedAt: "Just now",
  });
}

export function saveBuilderDraft(draft: BuilderDraft) {
  writeStored("naijashop-builder-draft", draft);
}

export function readWhatsAppMessages(): DemoWhatsAppMessage[] {
  return readStored<DemoWhatsAppMessage[]>("naijashop-whatsapp-messages", [
    { id: "wa-1", conversation: "Adaeze Okafor", role: "customer", text: "Hi! Is the Atlas Runner available in size 41?", time: "10:12" },
    { id: "wa-2", conversation: "Adaeze Okafor", role: "assistant", text: "Hi Adaeze — yes, the Atlas Runner in Onyx is available in size 41. It’s ₦68,500 and ready to ship from Lagos.", time: "10:12" },
    { id: "wa-3", conversation: "Adaeze Okafor", role: "customer", text: "Perfect. How much is delivery to Lekki?", time: "10:13" },
    { id: "wa-4", conversation: "Adaeze Okafor", role: "assistant", text: "Delivery to Lekki is ₦2,500 and usually arrives in 1–2 business days. Want me to create an order link?", time: "10:13" },
  ]);
}

export function saveWhatsAppMessages(messages: DemoWhatsAppMessage[]) {
  writeStored("naijashop-whatsapp-messages", messages);
}
