import type { Industry } from "./demoData";

type Group = Industry["group"];
const rows: Array<[string,string,Group,string,string]> = [
["fashion","Fashion & clothing","Commerce","Ready-to-wear, traditional fashion, streetwear, modest fashion","Collections, lookbook, size guide"],
["footwear","Footwear & shoe stores","Commerce","Sneakers, luxury shoes, sandals, custom footwear","Size guide, product variants, inventory"],
["beauty","Beauty, skincare & cosmetics","Commerce","Skincare, makeup, beauty retail, fragrance","Product routines, inventory, subscriptions"],
["salon","Hair salons & barbershops","Services","Hair salon, barber, braids, natural hair, nail studio","Appointments, staff availability, service menu"],
["makeup","Makeup artists & beauty studios","Services","Bridal makeup, editorial makeup, mobile artist","Bookings, service packages, client notes"],
["restaurant","Restaurants & food businesses","Food & hospitality","Casual dining, fine dining, Nigerian cuisine, food delivery","Menu, table reservations, pickup and delivery"],
["bakery","Bakeries, cakes & confectionery","Food & hospitality","Celebration cakes, pastries, desserts, bread","Pre-orders, menu add-ons, pickup windows"],
["catering","Catering & private chefs","Food & hospitality","Corporate catering, event catering, meal prep","Event enquiries, quotes, menu packages"],
["grocery","Grocery stores & supermarkets","Commerce","Supermarket, organic grocery, specialty foods","Inventory, delivery zones, repeat orders"],
["electronics","Electronics & gadgets","Commerce","Consumer electronics, smart home, computers, gaming","Product specifications, warranty, inventory"],
["phones","Phones, accessories & repairs","Commerce","Phone retail, accessories, repairs, refurbished devices","Device variants, repairs, warranty"],
["furniture","Furniture & home decor","Commerce","Furniture studio, home decor, custom pieces, lighting","Collections, quotations, delivery planning"],
["interior","Interior design & architecture","Creative & professional","Residential design, commercial design, styling","Projects, client enquiries, quotes"],
["real-estate","Real estate & property management","Property & mobility","Luxury property, rentals, property development","Property listings, viewings, agent management"],
["hotel","Hotels, guest houses & resorts","Food & hospitality","Boutique hotel, guest house, resort, serviced apartments","Rooms, availability, reservations"],
["travel","Travel agencies & tourism","Services","Tours, corporate travel, destination management","Trip packages, enquiries, booking calendar"],
["events","Events, weddings & planning","Services","Wedding planning, corporate events, decor, venue","Event enquiries, packages, client pipeline"],
["education","Schools, tutors & training","Services","Tutoring, online courses, training centre, coaching","Courses, enrolments, schedules"],
["fitness","Gyms, fitness & sports","Services","Gym, personal training, yoga, sports coaching","Classes, memberships, trainer schedules"],
["healthcare","Clinics & healthcare providers","Services","Clinic, diagnostics, therapy, wellness","Appointments, practitioners, patient intake"],
["pharmacy","Pharmacies & medical retail","Commerce","Community pharmacy, medical supplies, health retail","Inventory, prescription enquiries, delivery"],
["automotive","Automotive sales & repairs","Property & mobility","Car sales, auto repairs, parts, detailing","Vehicles, service bookings, quotes"],
["construction","Construction & building materials","Commerce","Building supplies, contractors, hardware","Quotations, materials, projects"],
["agriculture","Agriculture & agro-business","Commerce","Farm produce, agricultural inputs, livestock, food processing","Product lots, inventory, wholesale orders"],
["logistics","Logistics, courier & dispatch","Property & mobility","Courier, fleet, dispatch, freight","Shipments, drivers, delivery tracking"],
["cleaning","Cleaning & facility services","Services","Home cleaning, office cleaning, pest control","Bookings, service areas, staff schedules"],
["photography","Photography & videography","Creative & professional","Photography, videography, production studio","Projects, bookings, client galleries"],
["printing","Printing, publishing & signage","Creative & professional","Commercial printing, publishing, signage, packaging","Quotes, orders, production status"],
["jewelry","Jewelry, watches & accessories","Commerce","Fine jewelry, fashion jewelry, watches","Collections, variants, custom orders"],
["general-retail","General retail & wholesale","Commerce","General store, wholesale, distributor, market trader","Inventory, wholesale pricing, orders"],
["consulting","Consulting & advisory","Creative & professional","Management consulting, strategy, operations","Clients, proposals, appointments"],
["legal","Law firms & legal services","Creative & professional","Law firm, solicitor, legal consultancy","Practice areas, consultations, intake forms"],
["accounting","Accounting, tax & audit","Creative & professional","Bookkeeping, tax advisory, audit, payroll","Services, appointments, secure enquiries"],
["insurance","Insurance & risk advisory","Creative & professional","Brokerage, agency, corporate insurance","Coverage lines, quote requests, claims contact"],
["banking","Finance, lending & fintech","Creative & professional","Microfinance, lending, fintech, investment education","Products, eligibility, lead capture"],
["ngo","NGOs, charities & foundations","Creative & professional","Nonprofit, foundation, community initiative","Programs, impact stories, donations"],
["religious","Churches, mosques & faith communities","Services","Church, mosque, ministry, faith community","Services, events, giving, announcements"],
["government","Public institutions & associations","Creative & professional","Professional association, public office, union","Departments, notices, applications"],
["automotive-parts","Auto parts & spare parts","Commerce","Car parts, motorcycle parts, accessories","Fitment guide, catalogue, enquiries"],
["motorcycle","Motorcycle & mobility dealers","Property & mobility","Motorcycle sales, repairs, parts","Vehicle catalogue, service bookings"],
["transport","Transport & passenger services","Property & mobility","Shuttle, bus operator, airport transfer","Routes, schedules, booking enquiries"],
["car-rental","Car rental & chauffeur","Property & mobility","Self-drive rental, chauffeur, executive transport","Fleet, availability, reservations"],
["equipment-rental","Equipment & tool rental","Property & mobility","Construction equipment, event equipment, tools","Asset availability, reservations, deposits"],
["laundry","Laundry & dry cleaning","Services","Laundry, dry cleaning, pickup service","Service menu, pickup scheduling, order tracking"],
["plumbing","Plumbing & mechanical services","Services","Plumbing, HVAC, water systems","Emergency CTA, service areas, estimates"],
["electrical","Electrical & solar services","Services","Electrical contractor, solar installation, inverter","Services, quote requests, project gallery"],
["solar","Solar, inverter & energy","Commerce","Solar systems, batteries, energy solutions","System packages, consultations, installations"],
["security","Security & surveillance services","Services","Guard services, CCTV, access control","Service plans, site assessments, enquiries"],
["pest-control","Pest control & fumigation","Services","Residential pest control, commercial fumigation","Treatment plans, service areas, booking"],
["moving","Moving, relocation & storage","Property & mobility","House moving, office relocation, storage","Moving estimates, service areas, booking"],
["waste","Waste management & recycling","Services","Waste collection, recycling, sanitation","Pickup plans, service areas, subscriptions"],
["water","Water production & delivery","Commerce","Bottled water, dispenser supply, water delivery","Product catalogue, subscriptions, delivery"],
["fashion-accessories","Bags, leather goods & accessories","Commerce","Handbags, leather craft, belts, luggage","Collections, custom orders, product variants"],
["textiles","Textiles, fabrics & haberdashery","Commerce","Ankara, lace, aso-oke, upholstery fabric","Fabric catalogue, swatches, wholesale"],
["tailoring","Tailors & fashion ateliers","Services","Bespoke tailoring, alterations, uniforms","Fittings, measurements, appointments"],
["wedding","Bridal, wedding & occasion wear","Commerce","Bridal gowns, aso-ebi, occasion wear","Collections, appointments, custom orders"],
["kids","Baby, kids & maternity retail","Commerce","Baby products, kids fashion, maternity","Age categories, product variants, gift lists"],
["toys","Toys, games & hobby shops","Commerce","Educational toys, board games, hobbies","Catalogue, age filters, gift bundles"],
["books","Bookshops & educational supplies","Commerce","Bookstore, school supplies, stationery","Catalogue, authors, school lists"],
["stationery","Stationery & office supplies","Commerce","Office supplies, school stationery, art supplies","Catalogue, bulk orders, quote requests"],
["sports","Sports goods & outdoor","Commerce","Sportswear, equipment, outdoor gear","Collections, size guide, product variants"],
["music","Music schools, studios & instruments","Creative & professional","Music lessons, recording, instruments","Lesson bookings, studio sessions, catalogue"],
["entertainment","Entertainment & talent","Creative & professional","Talent agency, performers, production","Talent profiles, showreel, enquiries"],
["media","Media, news & publications","Creative & professional","Digital publication, magazine, news","Editorial feed, categories, subscriptions"],
["marketing","Marketing, branding & advertising","Creative & professional","Brand agency, social media, advertising","Case studies, services, discovery calls"],
["software","Software, IT & SaaS","Creative & professional","Software company, SaaS, IT consultancy","Product features, demos, subscriptions"],
["web-design","Web design & development","Creative & professional","Web studio, app development, product design","Portfolio, packages, project enquiry"],
["coworking","Coworking & business centres","Services","Coworking, serviced offices, meeting rooms","Plans, room availability, tours"],
["recruitment","Recruitment & HR services","Creative & professional","Recruitment, staffing, HR consultancy","Job listings, candidate intake, employer enquiries"],
["career","Career coaching & training","Services","CV writing, interview coaching, career mentoring","Packages, appointments, resources"],
["childcare","Daycare, nursery & childcare","Services","Daycare, preschool, after-school care","Programs, admissions, parent enquiries"],
["school","Primary & secondary schools","Services","Private school, academy, international school","Admissions, programs, calendar, parent portal"],
["university","Higher education & vocational","Services","College, vocational institute, professional training","Programs, applications, events"],
["language","Language schools & translation","Services","Language lessons, translation, interpretation","Courses, schedules, quote requests"],
["veterinary","Veterinary clinics & pet care","Services","Vet clinic, animal hospital, pet wellness","Appointments, pet profiles, care services"],
["pets","Pet stores, grooming & boarding","Commerce","Pet shop, grooming, boarding, pet supplies","Bookings, pet profiles, inventory"],
["beauty-wellness","Spa, massage & wellness","Services","Spa, massage, wellness retreat","Treatments, therapist schedules, bookings"],
["nutrition","Nutritionists & diet services","Services","Dietitian, meal plans, nutrition coaching","Consultations, programs, client intake"],
["mental-health","Counselling & mental wellness","Services","Counselling, therapy practice, support services","Practitioner profiles, appointment requests, resources"],
["dentistry","Dental clinics & orthodontics","Services","Dental clinic, orthodontics, dental surgery","Treatments, practitioners, appointments"],
["optical","Opticians & eye care","Commerce","Optical store, eye clinic, eyewear","Frame catalogue, eye tests, appointments"],
["laboratory","Diagnostic labs & testing","Services","Medical lab, diagnostics, sample collection","Test directory, locations, appointment requests"],
["events-venue","Event venues & halls","Services","Event centre, banquet hall, conference venue","Venue gallery, packages, availability"],
["decor","Event decoration & rentals","Services","Event decor, furniture rental, styling","Portfolio, packages, quote requests"],
["food-truck","Food trucks & street food","Food & hospitality","Food truck, quick service, street food","Menu, locations, preorder"],
["meal-prep","Meal prep & subscription food","Food & hospitality","Meal plans, office lunch, healthy meals","Weekly menus, subscriptions, delivery"],
["drinks","Drinks, juice & beverage brands","Commerce","Juice, coffee, beverages, water","Product catalogue, bundles, wholesale"],
["food-production","Food processing & packaged foods","Commerce","Packaged food, snacks, spices, ingredients","Product catalogue, wholesale, distributors"],
["fishery","Fish farms & seafood","Commerce","Fish farming, seafood retail, aquaculture","Stock availability, bulk orders, delivery"],
["livestock","Poultry, livestock & animal feed","Commerce","Poultry, cattle, animal feed, hatchery","Live stock, feed catalogue, bulk enquiries"],
["property-maintenance","Property maintenance & facilities","Services","Facility management, repairs, estate services","Service contracts, site inspections, work orders"],
["property-development","Property developers & estates","Property & mobility","Residential estates, commercial projects, land","Project listings, site visits, enquiries"],
["shortlet","Shortlets & serviced apartments","Food & hospitality","Holiday apartments, short stays, serviced flats","Units, availability, reservations"],
["wedding-services","Wedding vendors & creatives","Services","MC, makeup, photography, rentals, planning","Vendor packages, availability, enquiries"],
["freelancer","Freelancers & independent professionals","Creative & professional","Virtual assistant, writer, designer, consultant","Portfolio, services, discovery calls"],
["digital-products","Digital products & memberships","Creative & professional","Downloads, templates, memberships, online services","Digital delivery, subscriptions, access"],
["creator","Creators, influencers & personal brands","Creative & professional","Creator portfolio, public speaker, personal brand","Media kit, partnerships, content, enquiries"],
["wholesale-distribution","Wholesale & distribution","Commerce","FMCG distributor, importer, B2B supplier","Bulk catalogue, tier pricing, trade enquiries"],
["import-export","Importers & exporters","Commerce","Import trade, export produce, sourcing","Product lines, trade enquiries, documentation"],
["repairs","Repair & maintenance shops","Services","Appliance repair, electronics repair, phone repair","Service intake, diagnostics, job tracking"],
["laundry-products","Cleaning products & household goods","Commerce","Detergents, home care, janitorial supplies","Product catalogue, bulk pricing, subscriptions"],
["security-products","Safety equipment & workwear","Commerce","PPE, uniforms, safety equipment","Product specs, bulk quotes, inventory"],
["printing-merch","Branded merchandise & souvenirs","Commerce","Corporate gifts, branded apparel, souvenirs","Product catalogue, custom quote, artwork upload"],
["other","Other business / custom model","Creative & professional","Mixed business, new category, custom operation","Products, services, enquiries"]
];

export const businessIndustries: Industry[] = rows.map(([id,name,group,subcategories,modules]) => ({
  id,
  name,
  group,
  subcategories: subcategories.split(", "),
  modules: modules.split(", ")
}));

export type TemplateDesign = {
  id: string;
  name: string;
  style: string;
  description: string;
  layout: string;
  hero: "split" | "center" | "image" | "editorial" | "banner";
  composition: "catalogue" | "portfolio" | "booking" | "editorial" | "bento" | "menu" | "listing" | "service";
  palette: [string,string,string,string];
  font: "serif" | "sans" | "display";
  density: "airy" | "balanced" | "dense";
  sections: string[];
};

export const templateDesigns: TemplateDesign[] = [
  { id:"atelier", name:"Atelier", style:"Editorial luxury", description:"A cinematic, image-led opening with oversized editorial type, a considered story and a curated collection.", layout:"Full-bleed editorial hero", hero:"editorial", composition:"editorial", palette:["#211f1b","#e8dfd2","#a88a6a","#faf7f1"], font:"serif", density:"airy", sections:["Campaign hero","Featured collection","Brand story","Lookbook","Client notes","Newsletter"] },
  { id:"market", name:"Market", style:"Modern commerce", description:"A high-clarity shop with category navigation, search-led discovery, product grids and a visible path to checkout.", layout:"Search-first product grid", hero:"split", composition:"catalogue", palette:["#202722","#dce9df","#52735c","#f7f8f4"], font:"sans", density:"dense", sections:["Announcement bar","Search and categories","Popular products","Shop by category","Best sellers","Delivery promise"] },
  { id:"studio", name:"Studio", style:"Creative portfolio", description:"A portfolio-first experience with oversized project imagery, service capabilities and a direct enquiry path.", layout:"Masonry project showcase", hero:"image", composition:"portfolio", palette:["#24232a","#e6e2ed","#8373a0","#faf9fc"], font:"display", density:"airy", sections:["Project hero","Selected work","Capabilities","Process","Studio profile","Start a project"] },
  { id:"local", name:"Neighbourhood", style:"Warm local business", description:"A welcoming, trust-led website with location, opening information, reviews and WhatsApp contact.", layout:"Trust-led local landing page", hero:"center", composition:"service", palette:["#293b36","#e5eee8","#6c927f","#fbfaf5"], font:"sans", density:"balanced", sections:["Welcome hero","Why customers choose us","Services","Customer reviews","Location and hours","WhatsApp contact"] },
  { id:"reserve", name:"Reserve", style:"Booking-first", description:"A service-led design that brings availability, packages, practitioner or staff details and booking actions forward.", layout:"Booking and availability layout", hero:"split", composition:"booking", palette:["#332b28","#f0e5dc","#b47a62","#fffaf6"], font:"serif", density:"balanced", sections:["Booking hero","Service menu","Available times","Meet the team","Preparation guide","Book now"] },
  { id:"menu", name:"Gather", style:"Food and hospitality", description:"A menu-forward experience with food photography, menu categories, signature picks and pickup or reservation actions.", layout:"Restaurant menu layout", hero:"image", composition:"menu", palette:["#2d241f","#ead9c7","#bb7448","#fcf7ef"], font:"serif", density:"balanced", sections:["Restaurant hero","Signature dishes","Menu categories","Our kitchen","Reservations","Find us"] },
  { id:"estate", name:"Foundry", style:"Property and listings", description:"A structured listing experience with filters, featured properties or inventory, specification panels and enquiries.", layout:"Property listing and filters", hero:"banner", composition:"listing", palette:["#1e2b38","#dce5eb","#68859c","#f7f9fa"], font:"sans", density:"dense", sections:["Property search","Featured listings","Neighbourhood guide","Property details","Agent profile","Arrange a viewing"] },
  { id:"journal", name:"Journal", style:"Editorial and content", description:"A publication-style layout with a lead story, topic navigation, article cards and a strong reading experience.", layout:"Magazine and story feed", hero:"editorial", composition:"editorial", palette:["#29251f","#eee7d9","#a18a64","#fcfaf5"], font:"serif", density:"airy", sections:["Lead story","Latest stories","Topics","Editors pick","About the publication","Subscribe"] },
  { id:"bento", name:"Gridline", style:"Bold bento layout", description:"A modular, high-contrast grid that makes products, services, stats, proof and calls to action easy to scan.", layout:"Asymmetric bento grid", hero:"banner", composition:"bento", palette:["#17191c","#e4e7eb","#ed765b","#f8f8f6"], font:"display", density:"balanced", sections:["Statement hero","Key offer","Proof points","Featured work","How it works","Get started"] },
  { id:"wholesale", name:"Trade", style:"B2B catalogue", description:"A practical wholesale experience with bulk categories, trade benefits, specification details and quote requests.", layout:"Dense B2B catalogue", hero:"split", composition:"catalogue", palette:["#24323a","#dce6e8","#6d929c","#f5f8f8"], font:"sans", density:"dense", sections:["Trade announcement","Bulk catalogue","Industries served","How to order","Delivery coverage","Request a quote"] }
];

export type IndustryTemplate = {
  id:string; industryId:string; industryName:string; name:string; style:string;
  description:string; accent:string; layout:string; featured:boolean;
  designId:string; design:TemplateDesign;
};

export const industryTemplates: IndustryTemplate[] = businessIndustries.flatMap((industry, index) =>
  templateDesigns.map((design, designIndex) => ({
    id: `${industry.id}-${design.id}`,
    industryId: industry.id,
    industryName: industry.name,
    name: `${industry.name.split("&")[0].trim()} — ${design.name}`,
    style: design.style,
    description: `${design.description} Adapted for ${industry.name.toLowerCase()} businesses, including ${industry.subcategories.slice(0,2).join(" and ").toLowerCase()}.`,
    accent: design.palette[1],
    layout: design.layout,
    featured: designIndex === 0 || designIndex === 1,
    designId: design.id,
    design
  }))
);
