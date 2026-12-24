# Revision roadmap

- [x] Admin step 1: /admin shell with sign-in, owner-only setup, password reset, role guard, dashboard and enquiries (filters, drawer, notes, CSV, soft delete, activity log); enquiry forms also save to the enquiries table. Public HTML compared page by page against the previous build: identical apart from script preload file names.
- [x] Dec 11: insert the 4 real past enquiries supplied by the owner (Mr. Ajay, Ram Prasad, Eldho George, Sarvesh Verma) into enquiries; real leads, never delete in test cleanup; confirm visible in /admin/enquiries.
- [x] Admin step 2: all dashboard sections working; built-in content copied into the cms_ tables (scripts/cms-import.ts); builds pull edited rows with fallback to src/data; tested end to end with a temporary account and removed; final build identical to the previous build on all 135 pages.
- [ ] Not tested: staff invitation email, password-reset/confirmation emails, the optional DEPLOY_HOOK_URL publish button (no secret set), and Vercel/Hostinger live hosting.
- [x] Admin later steps: Blogs, Pages, Products, Locations, Media, Testimonials, Settings, Redirects, Users (staff invites must extend the sign-up restriction trigger). Waiting for the user's next step.
- [ ] Password-reset and confirmation emails on the live domain are untested; needs the owner to create the account at /admin/setup after deployment.

- [x] Nov 5 brief: expanded About, seven OT variants, four planning pages and two hubs; unique sections on 48 locality pages; explicit project/photo/delivery/company TODOs; public email and two address entities; two 1200+ word blogs and product connections. All 124 available paths checked for hydration/runtime errors, one H1, photos and FAQ agreement; no errors reproduced. Existing titles/design/LAF retained; missing company facts remain pending company supply.

- [ ] Deploy tested all-path Lovable-to-www 301 and noindex/follow fallback; blocked because publishing was declined. Public HTTP verification remains pending; old deployment was not unpublished.

- [x] Technical SEO: Hospital OT 301/removal, sitemap exclusions, image dimensions and 768px sources, WebP limits, local swap fonts/one preload, deferred enquiry module, native script-free FAQs, matching breadcrumbs, 404 links, host security headers and OT cross-links; 111 sitemap pages checked and 86 tests passed, design/submission logic retained.

- [x] Task 4: updated 28 named pages, verified 86 unlisted pages unchanged, all titles under 60 and descriptions 140–155 characters, synced social metadata and one SSR H1 per page; desktop/mobile checks and 82 tests passed; URL/title/H1 table prepared.

- [x] Task 3: updated organization/product/service schemas, generated 23 same-domain social crops and logo, preserved FAQ appearance with H3 questions; verified 114 SSR pages, synced FAQs, one H1 per page, desktop/mobile FAQ interactions and 47 passing tests.

- [x] Protect non-production hosts with noindex/nofollow in server HTML and an early-head fallback; verified 113 SSR pages and client navigation.
- [x] Localize 53 image source references (39 originals + 14 optimized variants), retain photos/alt text and hero priority, add Hospital photo TODO; verified all 365 rendered image instances across 113 pages use local paths.

- [x] Use www throughout SEO metadata, schemas, sitemap and robots without changing design/forms or page paths; verified server-rendered output on all 113 public pages and route/host tests.
- [ ] Add remaining sitemap lastmod values when authoritative page-specific content-change dates are supplied; seven pages changed in this revision have 2026-10-24, other dates remain unknown with a code-only TODO.

- [x] Replace placeholder company details everywhere.
- [x] Upgrade header Products menu and mobile hierarchy.
- [x] Rebuild footer columns and locality links.
- [x] Refocus and reorder homepage sections around Modular OT.
- [x] Add Modular OT options to product and enquiry experiences.
- [x] Add separate location directory.
- [x] Improve Contact page and add map.
- [x] Add floating Call and WhatsApp actions.
- [x] Validate routes, responsive layouts, links, and preview health.
- [x] Apply the ten supplied photos to their named products; avoid duplicating Semi Modular OT.
- [x] Verify updated product cards and pages.
- [x] Create static Blogs listing and article pages, connect header and static sitemap.
- [x] Verify Blogs navigation, empty state and tests without adding invented articles.
- [x] Fix mobile menu layering and verify interaction over page text.
- [x] Optimize image delivery and verify homepage/product loading without changing photo assignments.
- [x] Stabilize repeated mobile menu opening, closing and reopening after navigation; verify touch and focus restoration.
- [x] Add the company-supplied Google Search Console verification meta tag to every page head; verify in preview and built HTML.
- [x] Publish the company-supplied Laminar Air-Flow System wording verbatim on the Laminar Air Flow product page; verify exact text renders.
- [ ] Deploy the verification tag to the live origin, then complete verification in Search Console.- [x] Oct 28 content brief (9 tasks): expand Modular OT, wall/ceiling panels, HVAC, electrical, doors, pass box, MGPS, AGSS, pendant, scrub, OT light pages with company-supplied verbatim text; create /products/ot-table, /modular-ot-flooring, /ot-accessories, /digital-operation-theatre, /services/hospital-project-consulting; update /about; sitemap lastmod 2026-10-28; /products/laminar-air-flow untouched; final report with word counts and string sweep.

- [ ] Dec 24 Modular OT target-page brief: title/description, supplier and why-choose sections, 3 new FAQs, Product + Organization schema, links from state/city/home pages, long state titles on all 24 state pages (drop " | Unicare" over 60 chars; H1s unchanged), sitemap lastmod 2026-12-24; compare build and report.
