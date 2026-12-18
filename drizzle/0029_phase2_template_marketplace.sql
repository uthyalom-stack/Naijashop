-- Phase 2: scalable industry template marketplace and persistent template CMS.
INSERT INTO "industryDirectory" ("slug","name","groupName","subcategories","modules","sortOrder")
VALUES
('tailoring','Tailoring and fashion alterations','Services','["Bespoke tailoring","Alterations","Uniforms","Traditional wear"]'::jsonb,'["Service menu","Measurements","Appointments"]'::jsonb,60),
('bridal','Bridal and occasionwear','Commerce','["Wedding dresses","Bridal accessories","Occasionwear","Custom gowns"]'::jsonb,'["Products","Appointments","Custom orders"]'::jsonb,61),
('modest-fashion','Modest fashion','Commerce','["Abayas","Hijabs","Modest ready-to-wear","Prayer wear"]'::jsonb,'["Products","Collections","Size guide"]'::jsonb,62),
('fashion-rental','Fashion rental','Commerce','["Dress rental","Suit rental","Costume hire","Accessories"]'::jsonb,'["Catalogue","Availability","Reservations"]'::jsonb,63),
('nail-studio','Nail studios and technicians','Services','["Nail salon","Nail technician","Nail art","Mobile nail service"]'::jsonb,'["Service menu","Appointments","Staff profiles"]'::jsonb,64),
('tattoo-piercing','Tattoo and piercing studios','Services','["Tattoo studio","Piercing","Permanent makeup","Body art"]'::jsonb,'["Portfolio","Artist profiles","Consultations"]'::jsonb,65),
('spa-wellness','Spas and wellness retreats','Services','["Day spa","Massage retreat","Wellness centre","Sauna"]'::jsonb,'["Treatments","Appointments","Practitioners"]'::jsonb,66),
('nutrition','Nutrition and diet services','Services','["Dietitian","Meal planning","Nutrition coaching","Weight management"]'::jsonb,'["Programmes","Consultations","Client enquiries"]'::jsonb,67),
('mental-health','Counselling and mental health','Services','["Counselling","Therapy practice","Psychology","Support services"]'::jsonb,'["Practitioner profiles","Appointments","Resources"]'::jsonb,68),
('dentistry','Dental clinics and orthodontics','Services','["Dental clinic","Orthodontics","Dental surgery","Dental hygiene"]'::jsonb,'["Treatments","Practitioners","Appointments"]'::jsonb,69),
('optometry','Opticians and eye care','Services','["Optical store","Eye clinic","Eyewear","Eye testing"]'::jsonb,'["Product catalogue","Appointments","Locations"]'::jsonb,70),
('diagnostic-labs','Diagnostic laboratories','Services','["Medical laboratory","Diagnostics","Sample collection","Medical testing"]'::jsonb,'["Test directory","Locations","Appointments"]'::jsonb,71),
('physiotherapy','Physiotherapy and rehabilitation','Services','["Physiotherapy","Sports rehabilitation","Occupational therapy","Recovery clinic"]'::jsonb,'["Treatments","Practitioners","Appointments"]'::jsonb,72),
('veterinary','Veterinary clinics','Services','["Vet clinic","Animal hospital","Pet wellness","Livestock veterinary"]'::jsonb,'["Services","Appointments","Practitioner profiles"]'::jsonb,73),
('pet-grooming','Pet grooming and boarding','Services','["Pet grooming","Pet boarding","Pet daycare","Pet spa"]'::jsonb,'["Services","Bookings","Pet profiles"]'::jsonb,74),
('event-rentals','Event equipment rentals','Commerce','["Furniture rental","Audio visual hire","Marquee hire","Party equipment"]'::jsonb,'["Catalogue","Availability","Quote requests"]'::jsonb,75),
('party-supplies','Party supplies and gifts','Commerce','["Party decorations","Balloons","Party favours","Celebration supplies"]'::jsonb,'["Products","Collections","Bulk orders"]'::jsonb,76),
('entertainment','Entertainment and talent','Creative & professional','["Live performers","DJs","MCs","Talent agency"]'::jsonb,'["Portfolio","Packages","Bookings"]'::jsonb,77),
('dance-schools','Dance schools and studios','Services','["Dance academy","Dance fitness","Cultural dance","Children''s dance"]'::jsonb,'["Classes","Schedules","Enrolments"]'::jsonb,78),
('music-schools','Music schools and tutors','Services','["Music academy","Instrument lessons","Vocal coaching","Music production"]'::jsonb,'["Courses","Tutors","Schedules"]'::jsonb,79),
('art-galleries','Art galleries and exhibitions','Creative & professional','["Art gallery","Exhibitions","Art dealers","Curated collections"]'::jsonb,'["Artwork catalogue","Exhibitions","Artist profiles"]'::jsonb,80),
('crafts','Craft and handmade businesses','Commerce','["Handmade crafts","Ceramics","Textile craft","Woodwork"]'::jsonb,'["Products","Collections","Custom orders"]'::jsonb,81),
('handmade','Handmade product brands','Commerce','["Handmade gifts","Home crafts","Artisan goods","Personalised items"]'::jsonb,'["Products","Customisation","Collections"]'::jsonb,82),
('home-services','Home improvement services','Services','["Home improvement","Handyman","Renovation","Home inspection"]'::jsonb,'["Services","Bookings","Service areas"]'::jsonb,83),
('plumbing','Plumbing services','Services','["Plumbing contractor","Pipe repairs","Water systems","Drain services"]'::jsonb,'["Services","Emergency enquiries","Service areas"]'::jsonb,84),
('electrical','Electrical services','Services','["Electrical contractor","Solar installation","Wiring","Generator services"]'::jsonb,'["Services","Project gallery","Quote requests"]'::jsonb,85),
('pest-control','Pest control services','Services','["Fumigation","Termite control","Rodent control","Commercial pest management"]'::jsonb,'["Services","Bookings","Service areas"]'::jsonb,86),
('moving','Moving and relocation','Services','["House moving","Office relocation","Haulage","International moving"]'::jsonb,'["Services","Quote requests","Booking calendar"]'::jsonb,87),
('storage','Storage and warehousing','Property & mobility','["Self storage","Warehousing","Cold storage","Document storage"]'::jsonb,'["Facilities","Availability","Enquiries"]'::jsonb,88),
('coworking','Coworking and serviced offices','Property & mobility','["Coworking space","Private offices","Meeting rooms","Virtual offices"]'::jsonb,'["Spaces","Availability","Memberships"]'::jsonb,89),
('office-supplies','Office supplies and equipment','Commerce','["Office furniture","Office equipment","Consumables","Business supplies"]'::jsonb,'["Products","Bulk pricing","Inventory"]'::jsonb,90),
('stationery','Stationery and school supplies','Commerce','["School stationery","Office stationery","Art supplies","Books and paper"]'::jsonb,'["Products","Collections","Bulk orders"]'::jsonb,91),
('packaging','Packaging and packaging supplies','Commerce','["Food packaging","Branded packaging","Shipping materials","Industrial packaging"]'::jsonb,'["Products","Specifications","Bulk quotes"]'::jsonb,92),
('manufacturing','Manufacturing businesses','Commerce','["Industrial manufacturing","Custom fabrication","Consumer goods","Contract manufacturing"]'::jsonb,'["Product catalogue","Capabilities","Quote requests"]'::jsonb,93),
('food-manufacturing','Food manufacturing and processing','Commerce','["Packaged foods","Snacks","Spices","Food ingredients"]'::jsonb,'["Products","Wholesale orders","Distributors"]'::jsonb,94),
('import-export','Import and export businesses','Commerce','["Import trade","Export produce","Sourcing","Trade services"]'::jsonb,'["Product lines","Trade enquiries","Documentation"]'::jsonb,95),
('insurance','Insurance brokers and agencies','Creative & professional','["Life insurance","Business insurance","Motor insurance","Health cover"]'::jsonb,'["Coverage lines","Quote requests","Claims contact"]'::jsonb,96),
('fintech','Fintech and financial technology','Creative & professional','["Payments","Digital banking","Lending","Financial software"]'::jsonb,'["Product features","Pricing","Lead capture"]'::jsonb,97),
('recruitment','Recruitment and staffing','Services','["Recruitment agency","Executive search","Temporary staffing","Talent placement"]'::jsonb,'["Job listings","Candidate enquiries","Employer enquiries"]'::jsonb,98),
('hr-consulting','Human resources consulting','Creative & professional','["HR advisory","Payroll consulting","People operations","Training"]'::jsonb,'["Services","Consultations","Resources"]'::jsonb,99),
('language-schools','Language schools and translation','Services','["Language lessons","Translation","Interpretation","Corporate language training"]'::jsonb,'["Courses","Schedules","Quote requests"]'::jsonb,100),
('driving-schools','Driving schools','Services','["Driving lessons","Driving academy","Fleet training","Defensive driving"]'::jsonb,'["Courses","Instructors","Bookings"]'::jsonb,101),
('security-services','Security services','Services','["Security guards","CCTV installation","Access control","Security consulting"]'::jsonb,'["Services","Coverage areas","Quote requests"]'::jsonb,102),
('waste-management','Waste management and recycling','Services','["Waste collection","Recycling","Industrial waste","Environmental services"]'::jsonb,'["Services","Pickup requests","Service areas"]'::jsonb,103),
('water-supply','Water supply and treatment','Commerce','["Bottled water","Water delivery","Water treatment","Water equipment"]'::jsonb,'["Products","Delivery plans","Bulk orders"]'::jsonb,104),
('solar-energy','Solar and renewable energy','Commerce','["Solar installation","Solar products","Inverters","Battery systems"]'::jsonb,'["Products","Installation quotes","Project gallery"]'::jsonb,105),
('renewable-energy','Renewable energy services','Services','["Energy consulting","Solar maintenance","Energy audits","Power systems"]'::jsonb,'["Services","Projects","Consultations"]'::jsonb,106),
('marine-services','Marine and maritime services','Property & mobility','["Boat charter","Marine logistics","Boat repairs","Water transport"]'::jsonb,'["Fleet","Bookings","Service enquiries"]'::jsonb,107)
ON CONFLICT ("slug") DO NOTHING;

CREATE TABLE IF NOT EXISTS "siteTemplates" (
  "id" varchar(160) PRIMARY KEY,
  "industrySlug" varchar(80) NOT NULL REFERENCES "industryDirectory"("slug") ON DELETE CASCADE,
  "name" varchar(180) NOT NULL,
  "description" text NOT NULL,
  "style" varchar(80) NOT NULL,
  "layout" varchar(120) NOT NULL,
  "designKey" varchar(80) NOT NULL,
  "designConfig" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "supportedFeatures" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "access" varchar(16) NOT NULL DEFAULT 'Free',
  "minPlan" varchar(16) NOT NULL DEFAULT 'FREE',
  "featured" boolean NOT NULL DEFAULT false,
  "status" varchar(16) NOT NULL DEFAULT 'draft',
  "version" integer NOT NULL DEFAULT 1,
  "publishedVersion" integer,
  "previewImage" varchar(2048),
  "sortOrder" integer NOT NULL DEFAULT 0,
  "publishedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "site_templates_industry_status_idx" ON "siteTemplates" ("industrySlug","status","sortOrder");
CREATE INDEX IF NOT EXISTS "site_templates_featured_idx" ON "siteTemplates" ("status","featured","sortOrder");

CREATE TABLE IF NOT EXISTS "siteTemplateVersions" (
  "id" serial PRIMARY KEY,
  "templateId" varchar(160) NOT NULL REFERENCES "siteTemplates"("id") ON DELETE CASCADE,
  "version" integer NOT NULL,
  "snapshot" jsonb NOT NULL,
  "createdByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "site_template_versions_unique" UNIQUE ("templateId","version")
);

CREATE TABLE IF NOT EXISTS "siteTemplateFavorites" (
  "id" serial PRIMARY KEY,
  "userId" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "templateId" varchar(160) NOT NULL REFERENCES "siteTemplates"("id") ON DELETE CASCADE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "site_template_favorites_unique" UNIQUE ("userId","templateId")
);
CREATE INDEX IF NOT EXISTS "site_template_favorites_user_idx" ON "siteTemplateFavorites" ("userId");

WITH design_catalog("key","name","style","layout","composition","hero","font","density","palette","sections","navigation","card_style","description","rank") AS (
  VALUES
('editorial-luxe','Editorial Luxe','Editorial luxury','Full-bleed editorial story','editorial','image','serif','airy','["#211F1B","#E8DFD2","#A88A6A","#FAF7F1"]','["Campaign cover","Signature collection","Brand point of view","Editorial story","Featured selection","Client notes"]','minimal top navigation','oversized editorial cards','A cinematic, image-led opening with oversized typography and a magazine-like story.',1),
('catalogue-first','Catalogue First','Search-led commerce','Search and category storefront','catalogue','split','sans','dense','["#202722","#DCE9DF","#52735C","#F7F8F4"]','["Announcement bar","Search and categories","Featured products","Shop by category","Best sellers","Delivery promise"]','utility and category navigation','dense product tiles','A practical shopping layout that prioritises discovery, category navigation and product density.',2),
('street-culture','Street Culture','Bold contemporary','Asymmetric campaign grid','bento','banner','display','balanced','["#17191C","#E4E7EB","#ED765B","#F8F8F6"]','["Statement campaign","Drop countdown","Featured products","Community proof","Latest drop","Join the list"]','bold compact navigation','asymmetric bento tiles','A high-energy composition with offset blocks, punchy type and strong campaign moments.',3),
('minimal-boutique','Minimal Boutique','Minimal boutique','Whitespace-led collection grid','minimal','center','sans','airy','["#292823","#F1EEE8","#B8A995","#FCFBF8"]','["Quiet welcome","New arrivals","Curated categories","Material and craft","Customer notes","Contact"]','quiet centered navigation','spacious two-column cards','A restrained, whitespace-led design with calm typography and carefully spaced product cards.',4),
('lookbook','Visual Lookbook','Image-led lookbook','Horizontal editorial rail','lookbook','editorial','serif','airy','["#302720","#E9DED0","#9C765A","#FAF5EE"]','["Lookbook cover","Seasonal edit","Shop the story","Behind the scenes","Featured pieces","Newsletter"]','overlay navigation','horizontal image rail','A visual-first experience built around campaigns, image rails and shoppable stories.',5),
('booking-studio','Booking Studio','Booking-first service','Service menu and booking funnel','booking','split','serif','balanced','["#332B28","#F0E5DC","#B47A62","#FFFAF6"]','["Booking hero","Service menu","Packages and pricing","Meet the team","Availability","Book a session"]','service navigation with booking action','service menu cards','A conversion-focused service website that moves visitors from services to booking.',6),
('portfolio-masonry','Portfolio Masonry','Creative portfolio','Masonry project gallery','portfolio','image','display','airy','["#24232A","#E6E2ED","#8373A0","#FAF9FC"]','["Project statement","Selected work","Capabilities","Process","Studio profile","Start a project"]','portfolio navigation','masonry project tiles','A project-led portfolio with an asymmetric gallery and clear enquiry path.',7),
('local-trust','Neighbourhood','Community-first local','Trust-led local landing page','local','center','sans','balanced','["#293B36","#E5EEE8","#6C927F","#FBFAF5"]','["Welcome hero","Why customers choose us","Services and offers","Customer reviews","Location and hours","WhatsApp contact"]','simple local navigation','stacked trust cards','A warm, locally grounded website with trust signals, operating details and direct contact.',8),
('b2b-trade','Trade Desk','B2B wholesale','Bulk catalogue and quote workspace','trade','split','sans','dense','["#24323A","#DCE6E8","#6D929C","#F5F8F8"]','["Trade announcement","Bulk catalogue","Industries served","How to order","Delivery coverage","Request a quote"]','trade utility navigation','specification catalogue rows','A structured B2B experience with bulk ordering context, specifications and quote requests.',9),
('structured-listings','Structured Listings','Listings and discovery','Filterable listing cards','listing','banner','sans','balanced','["#1E2B38","#DCE5EB","#68859C","#F7F9FA"]','["Search hero","Featured listings","Browse categories","Listing details","Why choose us","Make an enquiry"]','search and filter navigation','filterable listing cards','A searchable listing experience for properties, venues, vehicles, rooms and other bookable inventory.',10)
)
INSERT INTO "siteTemplates" (
  "id","industrySlug","name","description","style","layout","designKey","designConfig",
  "supportedFeatures","access","minPlan","featured","status","version","publishedVersion","previewImage","sortOrder","publishedAt"
)
SELECT
  i."slug" || '-' || d."key",
  i."slug",
  i."name" || ' — ' || d."name",
  d."description" || ' Adapted for ' || lower(i."name") || ' businesses.',
  d."style",
  d."layout",
  d."key",
  jsonb_build_object(
    'composition', d."composition",
    'hero', d."hero",
    'font', d."font",
    'density', d."density",
    'palette', d."palette"::jsonb,
    'sections', d."sections"::jsonb,
    'navigation', d."navigation",
    'cardStyle', d."card_style",
    'industryName', i."name",
    'industryGroup', i."groupName",
    'modules', i."modules"
  ),
  i."modules" || jsonb_build_array(
    CASE WHEN i."groupName" = 'Commerce' THEN 'Products' ELSE 'Enquiries' END,
    CASE WHEN i."groupName" = 'Commerce' THEN 'Cart' ELSE 'Contact forms' END
  ),
  CASE WHEN d."rank" >= 7 THEN 'Premium' ELSE 'Free' END,
  CASE WHEN d."rank" >= 7 THEN 'GROWTH' ELSE 'FREE' END,
  d."rank" <= 2,
  'published',
  1,
  1,
  CASE
    WHEN i."slug" IN ('fashion','bags-accessories','bridal','modest-fashion','fashion-rental') THEN '/assets/loom-editorial.jpg'
    WHEN i."slug" = 'footwear' THEN '/assets/solemate-sneaker.webp'
    WHEN i."slug" IN ('beauty','hair-wigs','makeup','salon','nail-studio','spa-wellness') THEN '/assets/nuru-skincare.jpeg'
    ELSE NULL
  END,
  d."rank",
  now()
FROM "industryDirectory" i
CROSS JOIN design_catalog d
WHERE i."active" = true
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "siteTemplateVersions" ("templateId","version","snapshot")
SELECT "id","version",jsonb_build_object(
  'industrySlug',"industrySlug",'name',"name",'description',"description",'style',"style",'layout',"layout",
  'designKey',"designKey",'designConfig',"designConfig",'supportedFeatures',"supportedFeatures",
  'access',"access",'minPlan',"minPlan",'featured',"featured",'status',"status",
  'previewImage',"previewImage",'sortOrder',"sortOrder"
)
FROM "siteTemplates"
ON CONFLICT ("templateId","version") DO NOTHING;

-- Fail the migration if the persisted catalogue is incomplete or any active
-- industry is missing one of the ten distinct starter compositions.
DO $phase2_template_seed_guard$
DECLARE
  active_industries integer;
  template_records integer;
  underseeded_industries integer;
BEGIN
  SELECT COUNT(*) INTO active_industries
  FROM "industryDirectory" WHERE "active" = true;

  SELECT COUNT(*) INTO template_records
  FROM "siteTemplates" t
  INNER JOIN "industryDirectory" i ON i."slug" = t."industrySlug"
  WHERE i."active" = true;

  SELECT COUNT(*) INTO underseeded_industries
  FROM (
    SELECT i."slug"
    FROM "industryDirectory" i
    LEFT JOIN "siteTemplates" t ON t."industrySlug" = i."slug"
    WHERE i."active" = true
    GROUP BY i."slug"
    HAVING COUNT(DISTINCT t."designKey") < 10
  ) incomplete;

  IF active_industries < 100 THEN
    RAISE EXCEPTION 'Phase 2 requires at least 100 active industries; found %', active_industries;
  END IF;
  IF template_records < active_industries * 10 THEN
    RAISE EXCEPTION 'Phase 2 requires at least % template records; found %', active_industries * 10, template_records;
  END IF;
  IF underseeded_industries > 0 THEN
    RAISE EXCEPTION 'Phase 2 has % active industries with fewer than 10 distinct template compositions', underseeded_industries;
  END IF;
END
$phase2_template_seed_guard$;
