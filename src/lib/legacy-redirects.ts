// Addresses of the previous website that Google Search Console reported as 404.
// Each one answers with a permanent (301) redirect on every host: src/server.ts reads this
// list directly, scripts/gen-static.ts writes it into public/.htaccess and vercel.json.
// Keys are lower-case without a trailing slash; matching ignores case and a trailing slash.
const OT = "/products/modular-operation-theatre";
const MGPS = "/products/medical-gas-pipeline-system";

export const legacyRedirects: Readonly<Record<string, string>> = {
  "/modular-operation-theatre": OT,
  "/product/modular-operation-theatre": OT,
  "/product/modular-operation-theatre/feed": OT,
  "/modular-operation-theatres-manufacturers": OT,
  "/modular-operation-theatres-manufacturer": OT,
  "/modular-operation-theatres": OT,
  "/hospital-modular-operation-theater": OT,
  "/stainless-steel-modular-operation-theater": `${OT}/stainless-steel-modular-ot`,
  "/ppgi-modular-operation-theater": `${OT}/ppgi-modular-ot`,
  "/bioclad-modular-operation-theater": `${OT}/bioclad-modular-ot`,
  "/semi-modular-operation-theater": `${OT}/semi-modular-ot`,
  "/laminar-air-flow": "/products/laminar-air-flow",
  "/surgical-scrub-sink-station": "/products/surgical-scrub-sink-station",
  "/medical-gas-pipeline": MGPS,
  "/manifold-system": "/products/manifold-room-system",
  "/area-line-pressure-alarm": MGPS,
  "/medical-grade-pipe-and-fittings": MGPS,
  "/medical-grade-pipe-and-fittings-manufacturers": MGPS,
  "/air-plant": MGPS,
  "/agss-anti-gas-anesthestic-gas": "/products/agss",
  "/cssd-systems": "/products/cssd-systems",
  "/hospital-furniture": "/products/hospital-furniture",
  "/bed-head-panel": "/products/bed-head-panel",
  "/cubical-curtain-system-icu-track-curtain": "/products/cubicle-curtain-system",
  "/about-us": "/about",
  "/contact-us-2": "/contact",
  "/home": "/",
  "/shop": "/",
  "/product-category/uncategorized": "/",
  // Unfilled route templates that crawlers read out of page scripts; send them to the section page.
  "/resources/compliance/$slug": "/resources/compliance",
  "/resources/comparisons/$slug": "/resources/comparisons",
  "/products/modular-operation-theatre/$variant": OT,
  "/products/$slug": "/products",
  "/blogs/$slug": "/blogs",
};

export function legacyRedirect(pathname: string): string | undefined {
  let path = pathname;
  try { path = decodeURIComponent(pathname); } catch { /* keep the raw path */ }
  const key = path.replace(/\/+$/, "").toLowerCase();
  return Object.hasOwn(legacyRedirects, key) ? legacyRedirects[key] : undefined;
}

const escapeRegex = (value: string) => value.replace(/[.+*?^$()[\]{}|\\]/g, "\\$&");

/** Apache rule: case-insensitive, optional trailing slash, one hop straight to the canonical host. */
export const legacyHtaccessRule = (from: string, to: string, origin: string) => `RewriteRule ^${escapeRegex(from.slice(1))}/?$ ${origin}${to} [NC,L,R=301]`;

/** Vercel matches case-sensitively, so every letter becomes a two-case class. */
export const legacyVercelSource = (from: string) =>
  `${from.slice(1).split("/").map((segment) => `/(${escapeRegex(segment).replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`)})`).join("")}{/}?`;
