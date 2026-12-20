# Industry art direction and merchant personalisation

This document records how the template library moves beyond shared recolours. Every industry now has an explicit art-direction family, an industry-specific signature section, a conversion model, a licensed image set, and merchant-editable content and imagery.

## Traceability

- `shared/industryArtDirection.ts` defines 16 `IndustryFamily` values and maps all 107 industry slugs (106 production industries plus the QA fixture) to a family.
- Each mapping carries a headline, subhead, CTA, eyebrow, signature section, conversion model and image-set key. Missing or new industry slugs fall back to a group mapping and then to `community-local`.
- `shared/templateDesign.ts` resolves a `DesignRecipe` per template key. `resolveIndustryDesign()` combines the recipe with the industry art direction. `designRecipeSignature()` includes the art direction, so two industries with the same recipe key still produce different signatures.
- `shared/templateImagery.ts` maps every industry to one of 28 licensed image sets. Each image has `src`, `alt`, `role`, `title`, `source`, `license` and `artist`.
- `server/templateSeeds.ts` writes `designConfig.artDirection`, industry section names and an industry preview image into every newly seeded template.
- `client/src/components/template/TemplateSiteRenderer.tsx` exposes `data-art-family`, `data-art-signature`, `data-image-set` and `data-conversion` on the storefront root for QA and support.
- `docs/template-imagery-credits.md` lists every image source, licence, artist and the industries that use it.

## Families

| Family | Industries (examples) | Visual direction | Hero | Content | Signature section | Conversion |
| --- | --- | --- | --- | --- | --- | --- |
| `fashion-editorial` | fashion, bridal, tailoring | Oversized editorial type, 4:5 imagery, minimal surfaces | `editorial-split` | `collection-grid` | The campaign story | enquiry |
| `accessories-luxury` | jewellery, watches, bags | Centred luxury, square product stills, quiet borders | `centered-statement` | `masonry` | The atelier note | enquiry |
| `footwear-commerce` | footwear, electronics, sports | Dense catalogue, rounded cards, product facts | `product-focus` | `dense-grid` | The fit and finish | cart |
| `beauty-ritual` | beauty, spa, hair, nails | Soft radii, warm paper, ritual steps | `collage` | `bento` | The ritual | booking |
| `food-menu` | restaurant, bakery, catering | Menu-led type, dashed price rows, warm paper | `menu-board` | `menu-list` | Today's menu | order |
| `catering-events` | catering, events, weddings | Package boards, gallery grids, occasion copy | `package-board` | `package-tiers` | The event plan | quote |
| `hospitality-stay` | hotel, short-stay, travel | Full-bleed stay gallery, booking-led | `stay-gallery` | `room-list` | The stay | reservation |
| `property-search` | real estate, property, rentals | Search-first, listing tags, location copy | `search-results` | `property-results` | The neighbourhood | viewing |
| `automotive-inventory` | automotive, mobility | Dark inventory grid, spec tables | `inventory-grid` | `vehicle-list` | The inspection | enquiry |
| `logistics-coverage` | logistics, delivery, courier | Route map, coverage list, dark utility surface | `coverage-map` | `coverage-list` | The route | quote |
| `health-clinical` | health, clinic, pharmacy, dental | Trust badges, calm surfaces, service list | `service-trust` | `clinic-services` | The care plan | booking |
| `education-learning` | education, training, courses | Programme cards, process steps | `course-catalogue` | `course-list` | The curriculum | enrolment |
| `professional-trust` | legal, finance, consulting | Case-study led, proof points, restrained type | `case-study` | `case-study-grid` | The outcome | enquiry |
| `creative-portfolio` | photography, design, creative | Dark canvas, oversized work, project index | `campaign-cover` | `masonry` | Selected work | enquiry |
| `home-trade` | construction, trades, home services | Spec tables, process-led, strong borders | `trade-spec` | `trade-spec` | The specification | quote |
| `community-local` | local services, community, associations | Warm local cards, opening hours, contact-first | `local-welcome` | `editorial-grid` | Visit us | enquiry |

The exact industry mapping is in `docs/template-imagery-credits.md` and `shared/industryArtDirection.ts`.

## Merchant personalisation

The Storefront Studio now edits and persists:

- brand description, logo, favicon, contact email, contact phone and social links;
- hero, story, product, detail and gallery images, with a focal point;
- announcement text, about title/body, footer note;
- navigation links and page descriptions/visibility;
- the existing hero copy, CTA, palette, type system and section visibility.

Images can be entered as `https://` URLs or site-relative paths, or uploaded through `storefront.uploadImage`. Uploads are limited to JPEG, PNG, WebP or AVIF, 5 MB, and are verified by file signature before being stored in R2. If R2 is not configured, the API returns a clear configuration message instead of accepting a broken image.

## Licensed imagery

Images were sourced from Wikimedia Commons under CC0, CC BY, CC BY-SA or public-domain licences. They are stored locally so previews and published storefronts do not depend on third-party hotlinks. The image sets cover fashion, footwear, jewellery, beauty, food, hospitality, property, automotive, logistics, health, education, professional services, creative work, home trades and community businesses.

## Visual QA

`pnpm visual:qa` opens the template library, audits each template at desktop, tablet and 390×844 mobile, checks for horizontal overflow, broken images, and art-direction traceability, and writes screenshots plus `manifest.json` to `artifacts/visual-qa/`. Use `VISUAL_LIMIT=20` for a quick pass, `VISUAL_INDUSTRY=fashion` for one industry, or leave both unset for the full library.

The browser E2E suite (`node scripts/phase1-e2e.mjs`) opens all 2,120 published templates and now asserts `data-art-family`, `data-art-signature`, `data-image-set`, `data-conversion`, and the presence of hero imagery or a generated fallback.

## Design references

The directions were informed by the supplied `bolapsd-the-rail` storefront and current marketplace galleries:

- bolapsd — The Rail: https://bolapsd-the-rail.web.app
- Shopify Theme Store: https://themes.shopify.com/
- Wix eCommerce templates: https://www.wix.com/website/templates/html/online-store
- Webflow templates: https://webflow.com/templates
- Framer templates: https://www.framer.com/marketplace/templates/

These references were used for layout, type and imagery direction only. No third-party template code or assets were copied.
