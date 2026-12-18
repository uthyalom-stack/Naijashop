# NaijaShop Template Sourcing Catalogue

**Status:** Research batch 1 — in progress  
**Last reviewed:** 18 December 2026  
**Scope:** Public reference designs and potentially reusable source code for the first 14 target industries.

## Rules

- A repository is eligible for code adaptation only after checking its actual licence file and reviewing third-party dependencies and assets.
- A permissive code licence does not automatically license demo photography, fonts, icons, logos, or other bundled assets.
- Paid, subscription-only, permission-gated, or unclear-licence sources are excluded from implementation. They may appear in the separate exclusion register as design references only.
- We will not redistribute proprietary marketplace templates or package third-party templates as NaijaShop templates.
- Rebuild the chosen designs as original NaijaShop compositions, connect them to the existing merchant/storefront data model, and replace demo content with merchant-owned content.

## Research batch 1 — verified or promising open-source candidates

| Industry | Reference / source | Live preview | What is worth studying | Code-use status |
|---|---|---|---|---|
| Fashion & clothing | [Storefront template — prinnotech/ecommerce-template](https://github.com/prinnotech/ecommerce-template) | [Store demo](https://web-production-af80c6.up.railway.app) | Next.js storefront, editable brand identity, one-page checkout, catalogue, cart, reviews and admin patterns. | Candidate; verify repository licence and dependencies before copying. |
| Fashion & clothing | [Fashe — ColorlibHQ/Fashe](https://github.com/ColorlibHQ/Fashe) | [Preview](https://preview.colorlib.com/theme/fashe) | Apparel collection layout, product filtering, product blocks and cart drawer. | **Excluded from code reuse pending licence verification**; no root LICENSE file was found at the expected path. Reference only for now. |
| Footwear & accessories | [shoe_store — uakp98/shoe_store](https://github.com/uakp98/shoe_store) | [Live demo](https://uakp98.github.io/shoe_store/) | Shoe-focused product presentation and simple storefront structure. | Apache-2.0 identified by GitHub; retain licence and notices. Review bundled assets separately. |
| Beauty, hair & cosmetics | [Sorrel Lite — mikesmithdesign/sorrel-lite](https://github.com/mikesmithdesign/sorrel-lite) | [Live demo](https://sorrel-lite.vercel.app) | Editorial salon identity, warm palette, arch photography, booking form and opening-status treatment. | **Excluded from template redistribution**: creator terms prohibit including it in a paid product, template pack or subscription. Inspiration only. |
| Restaurants & food | [Restaurant template — atulcodex/Restaurant-website](https://github.com/atulcodex/Restaurant-website) | [Live demo](https://restaurant-website-atulcodex.netlify.app) | Restaurant-first hero, food imagery, menu presentation and single-page navigation. | README says open source/free; exact licence file still needs verification before reuse. |
| Restaurants & food | [Restaurant — TacticalReader/Restaurant-template-website](https://github.com/TacticalReader/Restaurant-template-website) | [Live demo](https://tacticalreader.github.io/Restaurant-template-website/) | Menu, reviews, slider, cart bar and ordering interactions. | MIT stated in README; verify root licence and third-party assets before copying. |
| Restaurants & food | [Restaurant Bootstrap — Themefisher](https://github.com/themefisher/restaurant-bootstrap) | [Demo link in repository](https://github.com/themefisher/restaurant-bootstrap) | Responsive restaurant landing page and menu structure. | MIT code; **demo images are not licensed for redistribution** according to repository notice. Code candidate only; replace all imagery. |
| Grocery & supermarkets | [Groceries Organic Store — teguhrianto/Groceries-Organic-Store](https://github.com/teguhrianto/Groceries-Organic-Store) | [Live demo](https://groceries.teguhrianto.my.id) | Grocery catalogue, category browsing, product imagery and ecommerce page structure. | MIT verified in repository LICENSE. Preserve copyright and licence notice; audit dependencies/assets. |
| Grocery & supermarkets | [Freshcart — mmrahmanbappi/100-free-html-templates](https://github.com/mmrahmanbappi/100-free-html-templates/tree/main/ecommerce/grocery-store) | [Demo and download details](https://github.com/mmrahmanbappi/100-free-html-templates/tree/main/ecommerce/grocery-store) | Aisle navigation, basket totals, quantity controls and delivery time-slot selection. | Licence not yet verified for this sub-template; do not copy code until checked. |
| Electronics & gadgets | [Electro — ColorlibHQ/Electro](https://github.com/ColorlibHQ/Electro) | [Preview](https://preview.colorlib.com/theme/electro) | Specification-led product cards, brand/rating details and comparison-friendly product pages. | **Excluded from code reuse pending licence verification**; no root LICENSE file was found at the expected path. Reference only for now. |
| Furniture & home décor | [Furn — themesine/furn](https://github.com/themesine/furn) | [Demo link in repository](https://github.com/themesine/furn) | Furniture-first visual hierarchy, large product imagery and category-led merchandising. | MIT verified in repository README; preserve copyright and licence notice. Audit assets. |
| Furniture & home décor | [FurniShop — nikitayadav19/furnishop-](https://github.com/nikitayadav19/furnishop-) | [Live demo](https://nikitayadav19.github.io/furnishop-/) | Responsive furniture product grid and cart interactions. | MIT stated in README; verify licence file and assets before adaptation. |
| Real estate | [Haven — jknithin36/haven](https://github.com/jknithin36/haven) | [Repository preview/details](https://github.com/jknithin36/haven) | Search/filter listings, property detail pages, saved homes, agent pages, viewing requests and admin workflows. | MIT verified in repository LICENSE. Preserve notice; review assets and dependencies. |
| Hotels & hospitality | [Hotel Website Template — LjoveX/Hotel-Website-Template](https://github.com/LjoveX/Hotel-Website-Template) | [Live demo](https://hungry-lovelace-dd978e.netlify.app/) | Multi-page hotel site with room/property imagery and contact pages. | MIT verified; preserve notice. Audit image and font rights. |
| Hotels & hospitality | [Seapalace — singdisain/seapalace-colorlib](https://github.com/singdisain/seapalace-colorlib) | [Preview linked in repository](https://github.com/singdisain/seapalace-colorlib) | Availability form, gallery, contact form and accommodation-oriented layout. | Mixed licensing: HTML original is CC BY 3.0 with footer credit; CMS adaptation is MIT. **Do not reuse until the exact files and attribution obligations are separated.** |
| Logistics & delivery | [GoCart — GreatStackDev/gocart](https://github.com/GreatStackDev/gocart) | [Live demo](https://gocart-gs.vercel.app) | Multi-vendor commerce architecture and responsive store patterns; less logistics-specific, useful for marketplace concepts. | MIT stated in repository; audit before reuse. Not a dedicated courier template. |
| Automotive | [CMC — hermitex/cmc](https://github.com/hermitex/cmc) | [Live deployment linked in repository](https://github.com/hermitex/cmc) | Vehicle inventory filtering by make/model/year, vehicle details and test-drive enquiries. | MIT stated in repository; verify exact licence file and third-party assets. |
| Photography & creative services | [Horizon — Cosmic-Themes/horizon](https://github.com/Cosmic-Themes/horizon) | [Live demo](https://horizon.cosmicthemes.com) | Photography-led composition, gallery presentation and image-first navigation. | GPL-3.0 identified. **Not approved for proprietary SaaS code reuse** without a deliberate copyleft review; use as design reference. |
| Photography & creative services | [Design/Photography Portfolio — pysunday](https://github.com/pysunday/DesignPhotographyPortfolio) | [Live demo](https://cosmic-cactus-65b8d8.netlify.app/en/) | Masonry portfolio, dark/light mode, multilingual structure and image presentation. | Licence still to be confirmed from repository files; hold as reference only. |
| Photography & creative services | [Lumen — Pixel & Oak](https://pixelandoak.com/templates/photography-portfolio-website-template/) | [Live demo](https://pixelandoak-lumen.pages.dev) | Filterable masonry gallery, accessible lightbox and client proofing workflow. | MIT stated by publisher; obtain and verify exact source repository/licence before copying. |
| Education & training | [170 Website Templates — dawidolko/Website-Templates](https://github.com/dawidolko/Website-Templates) | [Live catalogue](https://templateswebsite.dawidolko.pl) | Broad set of static layout references, including education and business sites. | Individual template licences need checking; repository-wide permission is not assumed. |
| Professional services | [Foundry — tailthemes/foundry](https://github.com/tailthemes/foundry) | [Live demo linked in repository](https://github.com/tailthemes/foundry) | Agency positioning, case studies, team profiles, services ledger and light/dark modes. | MIT stated in repository; review exact licence and assets. |
| Professional services | [Free Firm Site — digitallawyer/freefirmsite](https://github.com/digitallawyer/freefirmsite) | [Live demo](https://freefirmsite.com) | Law firm services, attorney profiles, trust-building content and enquiry pages. | Repository describes it as free; exact licence still needs checking before code reuse. |

## Additional open-source references worth inspecting

- [Next.js Ecommerce Starter — thefrontkit](https://github.com/thefrontkit/nextjs-ecommerce-starter): product listing, filters, product detail, variant selection and cart. MIT is stated in its README.
- [Next.js Ecommerce Starter — Epic Design Labs](https://nextjsecommercestarter.com/): broad cross-industry product catalogue concept; exact repository licence must be checked.
- [QloApps](https://github.com/Qloapps/QloApps): full hotel booking/PMS system, not just a visual template. Review its licence and architecture separately before considering any reuse.
- [Galleria](https://galleria.website/en/): self-hosted photography portfolio and admin system; GPLv3, so not approved for proprietary SaaS reuse without copyleft review.
- [Calder Lite](https://github.com/mikesmithdesign/calder-lite): photographer portfolio; creator explicitly prohibits including it in a paid product, template pack or subscription. Inspiration only.
- [Shutter](https://github.com/puikinsh/Shutter-Blogger-Template): dark-sidebar photography portfolio with fullscreen slider and masonry grid; verify its licence and bundled assets before reuse.

## Marketplace research policy

Wix, Ecwid, Shopify, Webflow and Framer remain valuable for studying layouts, merchandising patterns, onboarding and mobile experiences. Their marketplace templates are not presumed reusable. We will only implement source code where the actual licence grants the rights needed for NaijaShop's commercial, multi-merchant subscription product.

Webflow's free-template licence expressly prohibits redistributing or reselling the template or its components as a third-party marketplace template. Therefore, Webflow designs are reference-only unless separate permission is obtained.

## Exclusion register — current batch

| Source | Why excluded from implementation |
|---|---|
| Sorrel Lite | Creator terms prohibit inclusion in a paid product, template pack or subscription. |
| Calder Lite | Creator terms prohibit charging for access or including it in a paid product/template subscription. |
| Horizon | GPL-3.0 copyleft obligations conflict with our default proprietary SaaS approach unless specifically reviewed and accepted. |
| Fashe | No licence file found at the expected repository path; rights unclear. |
| Electro | No licence file found at the expected repository path; rights unclear. |
| Seapalace HTML original | CC BY 3.0 attribution/credit requirement; not approved until source-file boundaries and attribution are verified. |
| Webflow marketplace templates | Free licence forbids third-party marketplace redistribution/resale; paid templates are not assumed reusable. |
| Wix / Shopify / Framer / Ecwid marketplace templates | No permission to copy/repackage is assumed; reference-only unless explicit rights are confirmed. |

## Next research tasks

1. Reach at least 10 distinct visual references per each of the 14 industries (140+ references).
2. Capture actual desktop and mobile screenshots and record the distinctive layout/features.
3. Check the exact licence file for every candidate, including dependency and asset licences.
4. Separate reusable code, reference-only designs, and excluded/permission-required sources.
5. Score the best references for adaptation to NaijaShop's current stack and merchant feature model.
6. Build original NaijaShop compositions from the selected patterns; do not merely reskin imported demos.

**Important:** This is a first research batch, not the completed 140-reference catalogue. None of the listed candidates has yet been integrated into the NaijaShop codebase.
