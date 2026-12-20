import { eq } from "drizzle-orm";
import { industryDirectory, siteTemplates, siteTemplateVersions, type SiteTemplateDesignConfig } from "../drizzle/schema";
import { getDb } from "./db";
import { getIndustryAccent } from "../shared/templateArtDirection";
import { resolveIndustryDesign, sectionNamesForDesign } from "../shared/industryArtDirection";
import { imageForRole } from "../shared/templateImagery";
import {
  previewConfigForTemplate,
  sampleContentForTemplate,
  supportedPagesForComposition,
} from "../shared/templateMetadata";

type Database = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type Industry = typeof industryDirectory.$inferSelect;

export const templatePresets: Array<{
  key:string; name:string; style:string; layout:string; composition:SiteTemplateDesignConfig["composition"];
  hero:SiteTemplateDesignConfig["hero"]; font:SiteTemplateDesignConfig["font"]; density:SiteTemplateDesignConfig["density"];
  palette:string[]; sections:string[]; navigation:string; cardStyle:string; description:string;
}> = [
  {key:"editorial-luxe",name:"Editorial Luxe",style:"Luxury",layout:"Editorial",composition:"editorial",hero:"image",font:"serif",density:"airy",palette:["#211F1B","#E8DFD2","#A88A6A","#FAF7F1"],sections:["Campaign cover","Signature collection","Brand point of view","Editorial story","Featured selection","Client notes"],navigation:"minimal top navigation",cardStyle:"oversized editorial cards",description:"A cinematic, image-led opening with oversized typography and a magazine-like story."},
  {key:"catalogue-first",name:"Catalogue First",style:"Clean",layout:"Catalogue-first",composition:"catalogue",hero:"split",font:"sans",density:"dense",palette:["#202722","#DCE9DF","#52735C","#F7F8F4"],sections:["Announcement bar","Search and categories","Featured products","Shop by category","Best sellers","Delivery promise"],navigation:"utility and category navigation",cardStyle:"dense product tiles",description:"A practical shopping layout that prioritises discovery, category navigation and product density."},
  {key:"street-culture",name:"Street Culture",style:"Bold",layout:"Image-led",composition:"bento",hero:"banner",font:"display",density:"balanced",palette:["#17191C","#E4E7EB","#ED765B","#F8F8F6"],sections:["Statement campaign","Drop countdown","Featured products","Community proof","Latest drop","Join the list"],navigation:"bold compact navigation",cardStyle:"asymmetric bento tiles",description:"A high-energy composition with offset blocks, punchy type and strong campaign moments."},
  {key:"minimal-boutique",name:"Minimal Boutique",style:"Minimalist",layout:"Grid-based",composition:"minimal",hero:"center",font:"sans",density:"airy",palette:["#292823","#F1EEE8","#B8A995","#FCFBF8"],sections:["Quiet welcome","New arrivals","Curated categories","Material and craft","Customer notes","Contact"],navigation:"quiet centered navigation",cardStyle:"spacious two-column cards",description:"A restrained, whitespace-led design with calm typography and carefully spaced product cards."},
  {key:"lookbook",name:"Visual Lookbook",style:"Editorial",layout:"Editorial",composition:"lookbook",hero:"editorial",font:"serif",density:"airy",palette:["#302720","#E9DED0","#9C765A","#FAF5EE"],sections:["Lookbook cover","Seasonal edit","Shop the story","Behind the scenes","Featured pieces","Newsletter"],navigation:"overlay navigation",cardStyle:"horizontal image rail",description:"A visual-first experience built around campaigns, image rails and shoppable stories."},
  {key:"booking-studio",name:"Booking Studio",style:"Professional",layout:"Booking-focused",composition:"booking",hero:"split",font:"serif",density:"balanced",palette:["#332B28","#F0E5DC","#B47A62","#FFFAF6"],sections:["Booking hero","Service menu","Packages and pricing","Meet the team","Availability","Book a session"],navigation:"service navigation with booking action",cardStyle:"service menu cards",description:"A conversion-focused service website that moves visitors from services to booking."},
  {key:"portfolio-masonry",name:"Portfolio Masonry",style:"Creative",layout:"Content-focused",composition:"portfolio",hero:"image",font:"display",density:"airy",palette:["#24232A","#E6E2ED","#8373A0","#FAF9FC"],sections:["Project statement","Selected work","Capabilities","Process","Studio profile","Start a project"],navigation:"portfolio navigation",cardStyle:"masonry project tiles",description:"A project-led portfolio with an asymmetric gallery and clear enquiry path."},
  {key:"local-trust",name:"Neighbourhood",style:"Traditional",layout:"Single-page",composition:"local",hero:"center",font:"sans",density:"balanced",palette:["#293B36","#E5EEE8","#6C927F","#FBFAF5"],sections:["Welcome hero","Why customers choose us","Services and offers","Customer reviews","Location and hours","WhatsApp contact"],navigation:"simple local navigation",cardStyle:"stacked trust cards",description:"A warm, locally grounded website with trust signals, operating details and direct contact."},
  {key:"b2b-trade",name:"Trade Desk",style:"Corporate",layout:"Product-focused",composition:"trade",hero:"split",font:"sans",density:"dense",palette:["#24323A","#DCE6E8","#6D929C","#F5F8F8"],sections:["Trade announcement","Bulk catalogue","Industries served","How to order","Delivery coverage","Request a quote"],navigation:"trade utility navigation",cardStyle:"specification catalogue rows",description:"A structured B2B experience with bulk ordering context, specifications and quote requests."},
  {key:"structured-listings",name:"Structured Listings",style:"Modern",layout:"Multi-page",composition:"listing",hero:"banner",font:"sans",density:"balanced",palette:["#1E2B38","#DCE5EB","#68859C","#F7F9FA"],sections:["Search hero","Featured listings","Browse categories","Listing details","Why choose us","Make an enquiry"],navigation:"search and filter navigation",cardStyle:"filterable listing cards",description:"A searchable listing experience for properties, venues, vehicles, rooms and other bookable inventory."},
  {key:"alt-category-index",name:"Category Index",style:"Clean",layout:"Catalogue-first",composition:"catalogue",hero:"split",font:"sans",density:"dense",palette:["#182C2A","#E3ECE7","#668B7C","#F8FAF7"],sections:["Utility navigation","Category index","Featured shelf","Popular categories","Product information","Delivery details"],navigation:"expanded category navigation",cardStyle:"compact category-led product tiles",description:"A category-first store with an index rail, fast product discovery and compact product shelves."},
  {key:"alt-drop-campaign",name:"Drop Campaign",style:"Colourful",layout:"Image-led",composition:"bento",hero:"banner",font:"display",density:"balanced",palette:["#201B1B","#EADFD8","#D46A4E","#FBF7F4"],sections:["Campaign launch","New drop","Shop the drop","Brand story","Community notes","Join the list"],navigation:"campaign navigation with launch links",cardStyle:"large campaign product tiles",description:"A launch-focused storefront with a bold campaign cover, new-drop rail and editorial product storytelling."},
  {key:"alt-quick-order",name:"Quick Order Desk",style:"Modern",layout:"Product-focused",composition:"trade",hero:"split",font:"sans",density:"dense",palette:["#1E3038","#E0E9ED","#6C929E","#F7FAFB"],sections:["Quick order","Popular items","Repeat purchase","Delivery options","Bulk pricing","Order support"],navigation:"utility navigation with quick order",cardStyle:"compact order rows",description:"A practical repeat-order layout that puts product selection, quantity and ordering information first."},
  {key:"alt-service-menu",name:"Service Menu",style:"Minimalist",layout:"Service-focused",composition:"booking",hero:"center",font:"serif",density:"balanced",palette:["#332A2C","#F1E6E2","#B78375","#FFFAF8"],sections:["Welcome and booking","Service menu","Packages","Meet the team","Availability","Client preparation"],navigation:"service navigation with booking CTA",cardStyle:"tiered service menu cards",description:"A service-led layout with clear packages, inclusions, preparation notes and a direct booking path."},
  {key:"alt-team-practice",name:"Team & Practice",style:"Professional",layout:"Content-focused",composition:"portfolio",hero:"editorial",font:"serif",density:"airy",palette:["#272B32","#E5E8EC","#8293A8","#FAFBFC"],sections:["Practice introduction","Meet the team","Areas of expertise","How we work","Client outcomes","Consultation"],navigation:"practice navigation",cardStyle:"profile and credentials cards",description:"A people-first professional site that introduces the team, areas of expertise and consultation process."},
  {key:"alt-property-finder",name:"Property Finder",style:"Modern",layout:"Multi-page",composition:"listing",hero:"banner",font:"sans",density:"balanced",palette:["#1D2B3A","#E2E9EF","#7694AE","#F8FAFC"],sections:["Property search","Featured listings","Browse by location","Property details","Viewing process","Agent contact"],navigation:"property search navigation",cardStyle:"property listing cards with key facts",description:"A property discovery layout with search filters, listing facts and a clear viewing enquiry."},
  {key:"alt-availability",name:"Availability Board",style:"Playful",layout:"Booking-focused",composition:"booking",hero:"split",font:"sans",density:"balanced",palette:["#29372F","#E3EDE5","#7A9B80","#FAFCF8"],sections:["Availability hero","Available dates","Service options","Team and facilities","Booking information","Confirm a request"],navigation:"availability and booking navigation",cardStyle:"availability slot cards",description:"A booking-first layout that makes available services, dates and booking steps easy to scan."},
  {key:"alt-wholesale-quote",name:"Wholesale Quote",style:"Corporate",layout:"Product-focused",composition:"trade",hero:"split",font:"sans",density:"dense",palette:["#24323B","#E1E9EB","#7898A1","#F7FAFA"],sections:["Trade welcome","Product specifications","Order quantities","Pricing tiers","Delivery coverage","Request a quote"],navigation:"trade desk navigation",cardStyle:"specification and price rows",description:"A trade-focused catalogue with specifications, order quantities, pricing context and quote requests."},
  {key:"alt-case-study",name:"Case Study Journal",style:"Editorial",layout:"Content-focused",composition:"portfolio",hero:"editorial",font:"display",density:"airy",palette:["#27242B","#EAE5ED","#9584A2","#FCFAFD"],sections:["Featured case study","Challenge and approach","Selected outcomes","Related projects","About the studio","Start a project"],navigation:"case study navigation",cardStyle:"project outcome cards",description:"A story-driven portfolio that presents the challenge, approach and outcome behind selected work."},
  {key:"alt-local-guide",name:"Local Guide",style:"African-inspired",layout:"Single-page",composition:"local",hero:"center",font:"sans",density:"balanced",palette:["#2D3A34","#E7EEE9","#789482","#FBFCF8"],sections:["Local welcome","What we offer","Why choose us","Location and service area","Customer notes","Contact and directions"],navigation:"local guide navigation",cardStyle:"trust and location cards",description:"A locally grounded layout with service-area information, practical trust details and direct contact."},
];

export function snapshotOf(template: typeof siteTemplates.$inferSelect) {
  return {
    industrySlug:template.industrySlug,
    name:template.name,description:template.description,style:template.style,layout:template.layout,
    designKey:template.designKey,designConfig:template.designConfig,
    supportedPages:template.supportedPages,supportedFeatures:template.supportedFeatures,
    sampleContent:template.sampleContent,previewConfig:template.previewConfig,
    access:template.access,minPlan:template.minPlan,featured:template.featured,
    previewImage:template.previewImage,sortOrder:template.sortOrder,status:template.status,
  };
}

export function templateMetadataFor(input: {
  name:string; industry:Industry; composition:SiteTemplateDesignConfig["composition"]; modules:string[]; sections:string[];
}) {
  return {
    supportedPages:supportedPagesForComposition(input.composition),
    sampleContent:sampleContentForTemplate({
      name:input.name,industryName:input.industry.name,composition:input.composition,
      sections:input.sections,categories:input.modules,
    }),
    previewConfig:previewConfigForTemplate(),
  };
}

function featuresFor(industry: Industry) {
  return [...new Set([
    ...industry.modules,
    ...(industry.groupName === "Commerce" ? ["Products","Cart"] : ["Enquiries","Contact forms"]),
  ])];
}

function paletteForIndustry(industry: Industry, presetPalette: string[]) {
  const accent = getIndustryAccent(industry.slug,industry.groupName,presetPalette[2]);
  return [presetPalette[0],presetPalette[1],accent,presetPalette[3]];
}

function industryContext(industry: Industry) {
  const contexts: Record<string,string> = {
    fashion:"collections, size and colour choices, and campaign-led product discovery",
    footwear:"shoe styles, size guidance, fit notes and product variations",
    restaurant:"menu categories, food ordering and reservation enquiries",
    bakery:"cake ranges, custom orders, serving sizes and celebration enquiries",
    grocery:"aisle-based shopping, everyday essentials and delivery or pickup",
    salon:"service menus, stylist information and appointment requests",
    "hair-wigs":"wig styles, lengths, textures, care guidance and enquiries",
    beauty:"product routines, treatment information and personalised enquiries",
    "real-estate":"property search, listing facts, viewing requests and agent enquiries",
    hotel:"room types, amenities, stay details and availability enquiries",
    automotive:"vehicle listings, specifications, inspection requests and trade-in enquiries",
    photography:"portfolio galleries, packages, project stories and booking enquiries",
    education:"programmes, course details, admissions information and enquiries",
    construction:"project portfolios, service scopes, quotation requests and credentials",
    logistics:"delivery coverage, service options, shipment support and quote requests",
    furniture:"room collections, dimensions, materials and delivery information",
    electronics:"product specifications, warranty information and purchase guidance",
    agriculture:"produce categories, seasonal availability, bulk orders and delivery",
    "event-centres":"venue facilities, event packages, capacity and date enquiries",
    "car-rentals":"vehicle options, rental terms, availability and booking enquiries",
    "interior-design":"project galleries, design services, process and consultation requests",
  };
  return contexts[industry.slug] || (industry.groupName==="Food & hospitality"
    ? "menus or packages, availability details and direct customer enquiries"
    : industry.groupName==="Services"
      ? "service descriptions, team or provider information and appointment enquiries"
      : industry.groupName==="Property & mobility"
        ? "available listings, key specifications and viewing or booking enquiries"
        : industry.groupName==="Creative & professional"
          ? "selected work, specialist capabilities and project enquiries"
          : "industry-relevant categories, useful product or service details and direct enquiries");
}

function previewFor(industry: Industry): string | null {
  return imageForRole(industry.slug, "hero");
}

export async function seedTemplatesForIndustry(db: Database, industry: Industry) {
  const rows = templatePresets.map((preset,index) => {
    const design = resolveIndustryDesign(preset.key, industry.slug, industry.groupName);
    const sections = sectionNamesForDesign(design, preset.sections.length);
    return {
      id:`${industry.slug}-${preset.key}`,
      industrySlug:industry.slug,
      name:`${industry.name} — ${preset.name}`,
      description:`${preset.description} Designed for ${industry.name.toLowerCase()} businesses, with ${industryContext(industry)}.`,
      style:preset.style,layout:preset.layout,designKey:preset.key,
      designConfig:{
        composition:preset.composition,hero:preset.hero,font:preset.font,density:preset.density,
        palette:paletteForIndustry(industry,preset.palette),sections,navigation:preset.navigation,cardStyle:preset.cardStyle,
        industryName:industry.name,industryGroup:industry.groupName,modules:industry.modules,recipe:preset.key,
        artDirection:{
          family:design.artFamily,label:design.artDirection.label,signature:design.artDirection.signature,
          signatureSection:design.artDirection.signatureSection,conversion:design.artDirection.conversion,
          imageryKey:design.artDirection.imageryKey,
        },
      } satisfies SiteTemplateDesignConfig,
      ...templateMetadataFor({
        name:`${industry.name} — ${preset.name}`,industry,composition:preset.composition,
        modules:industry.modules,sections,
      }),
      supportedFeatures:featuresFor(industry),
      access:(index>=6 && index<10) || index>=15?"Premium":"Free",
      minPlan:(index>=6 && index<10) || index>=15?"GROWTH":"FREE",
      featured:index<=1,status:"published",version:1,publishedVersion:1,
      previewImage:previewFor(industry),sortOrder:index+1,
    };
  });
  const created = await db.insert(siteTemplates).values(rows).returning();
  if (created.length) {
    await db.insert(siteTemplateVersions).values(created.map(template=>({
      templateId:template.id,version:1,snapshot:snapshotOf(template),createdByUserId:null,
    }))).onConflictDoNothing();
  }
  return created.length;
}

export async function refreshTemplatesForIndustry(db: Database, previous: Industry, updated: Industry) {
  const templates = await db.select().from(siteTemplates).where(eq(siteTemplates.industrySlug, updated.slug));
  for (const template of templates) {
    const version = template.version + 1;
    const suffix = template.name.startsWith(previous.name) ? template.name.slice(previous.name.length) : ` — ${template.designKey}`;
    const design = resolveIndustryDesign(template.designKey, updated.slug, updated.groupName);
    const sections = sectionNamesForDesign(design, template.designConfig.sections.length || 5);
    const next = {
      ...template,
      name:`${updated.name}${suffix}`,
      description:`${template.description.replace(/ (?:Adapted for|Designed for) .*$/,"").replace(previous.name,updated.name)} Designed for ${updated.name.toLowerCase()} businesses, with ${industryContext(updated)}.`,
      designConfig:{
        ...template.designConfig,industryName:updated.name,industryGroup:updated.groupName,
        modules:updated.modules,palette:paletteForIndustry(updated,template.designConfig.palette),sections,
        artDirection:{
          family:design.artFamily,label:design.artDirection.label,signature:design.artDirection.signature,
          signatureSection:design.artDirection.signatureSection,conversion:design.artDirection.conversion,
          imageryKey:design.artDirection.imageryKey,
        },
      },
      supportedFeatures:featuresFor(updated),
      ...templateMetadataFor({
        name:`${updated.name}${suffix}`,industry:updated,
        composition:template.designConfig.composition,modules:updated.modules,
        sections,
      }),
      previewImage:previewFor(updated),
      version,
      publishedVersion:template.status==="published"?version:template.publishedVersion,
      updatedAt:new Date(),
    };
    const [saved] = await db.update(siteTemplates).set(next).where(eq(siteTemplates.id,template.id)).returning();
    await db.insert(siteTemplateVersions).values({
      templateId:saved.id,version:saved.version,snapshot:snapshotOf(saved),createdByUserId:null,
    }).onConflictDoNothing();
  }
}
