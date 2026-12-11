// Which editable content documents belong to which public page (admin editors only).
import { staticPaths } from "@/lib/static-pages";
import { codeBase, isLockedDoc } from "@/lib/cms/apply";
import { products, modularOtOptions } from "@/data/products";
import { productLongForm, productExtraSections, variantSections } from "@/data/product-long-form";
import { variantExpansion } from "@/data/variant-expansion";
import { systemPages } from "@/data/systems";
import { planningExpansion } from "@/data/planning-expansion";
import { aboutFaqs, planningFaqs } from "@/data/expansion-faqs";
import { locations } from "@/data/locations";
import { stateLocal } from "@/data/state-local";
import { stateOtExtra } from "@/data/state-ot-extra";
import { cities, cityPath } from "@/data/cities";
import { compliance, comparisons } from "@/data/resources";
import { homeDefaults } from "@/data/home-content";
import { aboutExpansion } from "@/data/about-expansion";
import { generalFaqs } from "@/data/faqs";
import { pageSeo, type PageCopy } from "@/data/page-seo";

export type Doc = { key: string; label: string; value: unknown; only?: string[]; omit?: string[] };
export type PageType = "page" | "product" | "location" | "guide";
export type PageInfo = {
  path: string; title: string; type: PageType; locked: boolean;
  table: "cms_pages" | "cms_products" | "cms_locations"; slug: string;
  /** Required columns when the row does not exist yet. */
  defaults: Record<string, string | null>;
};

export const LOCKED_PATH = "/products/laminar-air-flow";
const OT_STATE = "/modular-operation-theatre-manufacturers-in/";
const MGPS_STATE = "/medical-gas-pipeline-manufacturers-in/";
const words = (path: string) => (path === "/" ? "Home" : (path.split("/").pop() ?? path).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()));

export function pageInfo(path: string): PageInfo {
  const locked = path === LOCKED_PATH;
  const product = /^\/products\/([^/]+)$/.exec(path)?.[1];
  const p = product ? products.find((x) => x.slug === product) : undefined;
  if (p) return { path, title: p.name, type: "product", locked, table: "cms_products", slug: p.slug, defaults: { name: p.name, short_name: p.shortName, category: p.category } };
  const state = path.startsWith(OT_STATE) ? locations.find((l) => l.slug === path.slice(OT_STATE.length)) : path.startsWith(MGPS_STATE) ? locations.find((l) => l.slug === path.slice(MGPS_STATE.length)) : undefined;
  if (state) {
    const ot = path.startsWith(OT_STATE);
    return { path, title: `${state.name}: ${ot ? "Modular OT" : "Medical gas pipeline"} page`, type: "location", locked, table: "cms_locations", slug: path, defaults: { title: `${state.name}: ${ot ? "Modular OT" : "Medical gas pipeline"}`, state: state.name, city: null, product_slug: ot ? "modular-operation-theatre" : "medical-gas-pipeline-system" } };
  }
  const city = cities.find((c) => cityPath(c) === path);
  if (city) return { path, title: `${city.name}: ${city.kind === "mgps" ? "Medical gas pipeline" : "Modular OT"} city page`, type: "location", locked, table: "cms_locations", slug: path, defaults: { title: city.heading, state: city.state, city: city.name, product_slug: city.kind === "mgps" ? "medical-gas-pipeline-system" : "modular-operation-theatre" } };
  const guide = [...compliance, ...comparisons].find((r) => path.endsWith(`/${r.slug}`) && path.startsWith("/resources/"));
  if (guide) return { path, title: guide.title, type: "guide", locked, table: "cms_pages", slug: path, defaults: {} };
  const option = /^\/products\/modular-operation-theatre\/([^/]+)$/.exec(path)?.[1];
  const title = option ? (modularOtOptions.find((o) => o.slug === option)?.name ?? words(path)) : (systemPages.find((s) => s.path === path)?.name ?? pageSeo[path]?.h1 ?? words(path));
  return { path, title, type: "page", locked, table: "cms_pages", slug: path, defaults: {} };
}

/** Every public page except single blog posts (those are edited under Blogs). */
export const listPages = (): PageInfo[] => staticPaths().filter((path) => !/^\/blogs\/.+/.test(path)).map(pageInfo);

const doc = (key: string, label: string, current: unknown, extra: Partial<Doc> = {}): Doc[] =>
  current === undefined || current === null || isLockedDoc(key) ? [] : [{ key, label, value: codeBase(key, current), ...extra }];

/** Text documents shown in the page editor, in page order. Shared documents are owned by one page only. */
export function docsFor(path: string): Doc[] {
  if (path === "/") return doc("home", "Homepage sections", homeDefaults);
  if (path === "/about") return [...doc("about", "About page sections", aboutExpansion), ...doc("faqs:about", "About FAQs", aboutFaqs)];
  if (path === "/faqs") return doc("faqs:general", "General FAQs", generalFaqs);
  const product = /^\/products\/([^/]+)$/.exec(path)?.[1];
  if (product) return [
    ...doc(`product:${product}`, "Product details", products.find((p) => p.slug === product)),
    ...doc(`longform:${product}`, "Long page sections", productLongForm[product]),
    ...doc(`extra:${product}`, "Extra sections", productExtraSections[product]),
  ];
  const option = /^\/products\/modular-operation-theatre\/([^/]+)$/.exec(path)?.[1];
  if (option) return [
    ...doc(`option:${option}`, "Option name and summary", modularOtOptions.find((o) => o.slug === option)),
    ...doc(`variantx:${option}`, "Page sections", variantExpansion[option]),
    ...doc(`variantsec:${option}`, "Extra sections", variantSections[option]),
  ];
  if (path.startsWith(OT_STATE)) {
    const slug = path.slice(OT_STATE.length);
    return [
      ...doc(`location:${slug}`, "State basics (shared with the medical gas page)", locations.find((l) => l.slug === slug)),
      ...doc(`statelocal:${slug}`, "Local details", stateLocal[slug], { omit: ["mgps"] }),
      ...doc(`stateot:${slug}`, "Modular OT sections and FAQs", stateOtExtra[slug]),
    ];
  }
  if (path.startsWith(MGPS_STATE)) return doc(`statelocal:${path.slice(MGPS_STATE.length)}`, "Medical gas paragraph", stateLocal[path.slice(MGPS_STATE.length)], { only: ["mgps"] });
  const city = cities.find((c) => cityPath(c) === path);
  if (city) return doc(`city:${city.slug}`, "City page content", city);
  const guide = path.startsWith("/resources/") ? [...compliance, ...comparisons].find((r) => path.endsWith(`/${r.slug}`)) : undefined;
  if (guide) return doc(`resource:${guide.slug}`, "Guide content", guide);
  return [
    ...doc(`system:${path}`, "Page content", systemPages.find((s) => s.path === path)),
    ...doc(`planning:${path}`, "Planning sections", planningExpansion[path]),
    ...doc(`planningfaqs:${path}`, "FAQs", planningFaqs[path]),
  ];
}

export const seoKey = (path: string) => `seo:${path}`;
/** Built-in title / description / H1 / canonical choices for a page (may be empty: the page then uses its own defaults). */
export const seoBase = (path: string): PageCopy => codeBase(seoKey(path), pageSeo[path] ?? {});

/** The part of a document this page may edit. */
export function viewOf(d: Doc, value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value) || (!d.only && !d.omit)) return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([key]) => (d.only ? d.only.includes(key) : !d.omit?.includes(key))));
}
