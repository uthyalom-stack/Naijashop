-- Expand every active industry from ten to twenty distinct storefront starting points.
WITH presets(sort_order, design_key, preset_name, style, layout, composition, hero, font, density, palette, sections, navigation, card_style, description) AS (
  VALUES
(11,'alt-category-index','Category Index','Navigation-led commerce','Split category index and product shelf','catalogue','split','sans','dense','["#182C2A","#E3ECE7","#668B7C","#F8FAF7"]'::jsonb,'["Utility navigation","Category index","Featured shelf","Popular categories","Product information","Delivery details"]'::jsonb,'expanded category navigation','compact category-led product tiles','A category-first store with an index rail, fast product discovery and compact product shelves.'),
(12,'alt-drop-campaign','Drop Campaign','Campaign-led retail','Full-width launch campaign and product rail','bento','banner','display','balanced','["#201B1B","#EADFD8","#D46A4E","#FBF7F4"]'::jsonb,'["Campaign launch","New drop","Shop the drop","Brand story","Community notes","Join the list"]'::jsonb,'campaign navigation with launch links','large campaign product tiles','A launch-focused storefront with a bold campaign cover, new-drop rail and editorial product storytelling.'),
(13,'alt-quick-order','Quick Order Desk','Fast reorder commerce','Compact order list with quantity controls','trade','split','sans','dense','["#1E3038","#E0E9ED","#6C929E","#F7FAFB"]'::jsonb,'["Quick order","Popular items","Repeat purchase","Delivery options","Bulk pricing","Order support"]'::jsonb,'utility navigation with quick order','compact order rows','A practical repeat-order layout that puts product selection, quantity and ordering information first.'),
(14,'alt-service-menu','Service Menu','Service menu editorial','Priced service menu and appointment path','booking','center','serif','balanced','["#332A2C","#F1E6E2","#B78375","#FFFAF8"]'::jsonb,'["Welcome and booking","Service menu","Packages","Meet the team","Availability","Client preparation"]'::jsonb,'service navigation with booking CTA','tiered service menu cards','A service-led layout with clear packages, inclusions, preparation notes and a direct booking path.'),
(15,'alt-team-practice','Team & Practice','People-led professional','Team profiles and expertise grid','portfolio','editorial','serif','airy','["#272B32","#E5E8EC","#8293A8","#FAFBFC"]'::jsonb,'["Practice introduction","Meet the team","Areas of expertise","How we work","Client outcomes","Consultation"]'::jsonb,'practice navigation','profile and credentials cards','A people-first professional site that introduces the team, areas of expertise and consultation process.'),
(16,'alt-property-finder','Property Finder','Search-led listings','Search filters with featured property cards','listing','banner','sans','balanced','["#1D2B3A","#E2E9EF","#7694AE","#F8FAFC"]'::jsonb,'["Property search","Featured listings","Browse by location","Property details","Viewing process","Agent contact"]'::jsonb,'property search navigation','property listing cards with key facts','A property discovery layout with search filters, listing facts and a clear viewing enquiry.'),
(17,'alt-availability','Availability Board','Availability-led booking','Availability board and booking cards','booking','split','sans','balanced','["#29372F","#E3EDE5","#7A9B80","#FAFCF8"]'::jsonb,'["Availability hero","Available dates","Service options","Team and facilities","Booking information","Confirm a request"]'::jsonb,'availability and booking navigation','availability slot cards','A booking-first layout that makes available services, dates and booking steps easy to scan.'),
(18,'alt-wholesale-quote','Wholesale Quote','Trade catalogue','Specification table and quote workspace','trade','split','sans','dense','["#24323B","#E1E9EB","#7898A1","#F7FAFA"]'::jsonb,'["Trade welcome","Product specifications","Order quantities","Pricing tiers","Delivery coverage","Request a quote"]'::jsonb,'trade desk navigation','specification and price rows','A trade-focused catalogue with specifications, order quantities, pricing context and quote requests.'),
(19,'alt-case-study','Case Study Journal','Project storytelling','Editorial case study and outcome cards','portfolio','editorial','display','airy','["#27242B","#EAE5ED","#9584A2","#FCFAFD"]'::jsonb,'["Featured case study","Challenge and approach","Selected outcomes","Related projects","About the studio","Start a project"]'::jsonb,'case study navigation','project outcome cards','A story-driven portfolio that presents the challenge, approach and outcome behind selected work.'),
(20,'alt-local-guide','Local Guide','Neighbourhood discovery','Local guide with trust and location panels','local','center','sans','balanced','["#2D3A34","#E7EEE9","#789482","#FBFCF8"]'::jsonb,'["Local welcome","What we offer","Why choose us","Location and service area","Customer notes","Contact and directions"]'::jsonb,'local guide navigation','trust and location cards','A locally grounded layout with service-area information, practical trust details and direct contact.')
),
inserted AS (
  INSERT INTO "siteTemplates" (
    "id","industrySlug","name","description","style","layout","designKey","designConfig",
    "supportedFeatures","access","minPlan","featured","status","version","publishedVersion","previewImage","sortOrder"
  )
  SELECT
    industry."slug" || '-' || preset.design_key,
    industry."slug",
    industry."name" || ' — ' || preset.preset_name,
    preset.description || ' Adapted for ' || lower(industry."name") || ' businesses.',
    preset.style,preset.layout,preset.design_key,
    jsonb_build_object(
      'composition',preset.composition,'hero',preset.hero,'font',preset.font,'density',preset.density,
      'palette',preset.palette,'sections',preset.sections,'navigation',preset.navigation,
      'cardStyle',preset.card_style,'industryName',industry."name",'industryGroup',industry."groupName",'modules',industry."modules"
    ),
    industry."modules" || CASE WHEN industry."groupName"='Commerce' THEN '["Products","Cart"]'::jsonb ELSE '["Enquiries","Contact forms"]'::jsonb END,
    CASE WHEN preset.sort_order >= 16 THEN 'Premium' ELSE 'Free' END,
    CASE WHEN preset.sort_order >= 16 THEN 'GROWTH' ELSE 'FREE' END,
    false,'published',1,1,
    CASE
      WHEN industry."slug" IN ('fashion','bags-accessories','bridal','modest-fashion','fashion-rental') THEN '/assets/loom-editorial.jpg'
      WHEN industry."slug"='footwear' THEN '/assets/solemate-sneaker.webp'
      WHEN industry."slug" IN ('beauty','hair-wigs','makeup','salon','nail-studio','spa-wellness') THEN '/assets/nuru-skincare.jpeg'
      ELSE NULL
    END,
    preset.sort_order
  FROM "industryDirectory" industry CROSS JOIN presets preset
  WHERE industry."active"=true
    AND NOT EXISTS (
      SELECT 1 FROM "siteTemplates" existing
      WHERE existing."industrySlug"=industry."slug" AND existing."designKey"=preset.design_key
    )
  RETURNING *
)
INSERT INTO "siteTemplateVersions" ("templateId","version","snapshot","createdByUserId")
SELECT
  template."id",1,
  jsonb_build_object(
    'industrySlug',template."industrySlug",'name',template."name",'description',template."description",
    'style',template."style",'layout',template."layout",'designKey',template."designKey",
    'designConfig',template."designConfig",'supportedFeatures',template."supportedFeatures",
    'access',template."access",'minPlan',template."minPlan",'featured',template."featured",
    'previewImage',template."previewImage",'sortOrder',template."sortOrder",'status',template."status"
  ),
  NULL
FROM inserted template
ON CONFLICT ("templateId","version") DO NOTHING;
