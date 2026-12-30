import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { SITE_URL } from "../src/lib/site-url";
const routePaths = readdirSync("src/routes").filter((file) => file.endsWith(".tsx")).flatMap((file) => {
  const match = readFileSync(`src/routes/${file}`, "utf8").match(/createFileRoute\(["']([^"']+)["']\)/);
  const path = match?.[1]?.replace(/(.)\/+$/, "$1");
  return path && !path.includes("$") && !path.startsWith("/admin") && !["/search", "/page-not-found"].includes(path) ? [path] : [];
}).sort();
writeFileSync("src/lib/public-route-paths.ts", `// Generated from src/routes by scripts/gen-static.ts; do not edit manually.\nexport const publicRoutePaths: string[] = ${JSON.stringify(routePaths, null, 2)};\n`);
const { staticPaths } = await import("../src/lib/static-pages");
const { sitemapXml } = await import("../src/lib/sitemap");
const ORIGIN = SITE_URL;
const paths = staticPaths();
writeFileSync("prerender-pages.json", JSON.stringify([...paths, "/page-not-found", "/admin"], null, 0));
writeFileSync("public/sitemap.xml", sitemapXml());
writeFileSync("public/robots.txt", `User-agent: *\nAllow: /\nDisallow: /search\nDisallow: /admin\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// Redirects from the admin dashboard, written into each host's own rules.
const { activeRedirects } = await import("../src/lib/cms/redirects");
const redirects = activeRedirects(paths);
const BEGIN = "# BEGIN dashboard redirects (generated at build; edit them in the admin dashboard)";
const END = "# END dashboard redirects";
const esc = (value: string) => value.replace(/[.+*?^$()[\]{}|\\]/g, "\\$&");
const block = [BEGIN, ...redirects.map((r) => `RewriteRule ^${esc(r.from.slice(1))}/?$ ${r.to} [L,R=${r.code}]`), END].join("\n");
let htaccess = readFileSync("public/.htaccess", "utf8");
if (htaccess.includes(BEGIN)) htaccess = htaccess.replace(new RegExp(`${esc(BEGIN)}[\\s\\S]*?${esc(END)}`), () => block);
else if (redirects.length) htaccess = htaccess.replace("RewriteRule ^(blog|reset-password|projects)", () => `${block}\nRewriteRule ^(blog|reset-password|projects)`);
writeFileSync("public/.htaccess", htaccess);

// Old-website addresses (src/lib/legacy-redirects.ts); a dashboard redirect for the same address wins.
const { legacyRedirects, legacyHtaccessRule, legacyVercelSource } = await import("../src/lib/legacy-redirects");
const taken = new Set(redirects.map((r) => r.from.toLowerCase()));
const legacy = Object.entries(legacyRedirects).filter(([from]) => !taken.has(from));
const L_BEGIN = "# BEGIN old website redirects (generated from src/lib/legacy-redirects.ts)";
const L_END = "# END old website redirects";
const legacyBlock = [L_BEGIN, ...legacy.map(([from, to]) => legacyHtaccessRule(from, to, ORIGIN)), L_END].join("\n");
htaccess = readFileSync("public/.htaccess", "utf8");
htaccess = htaccess.includes(L_BEGIN) ? htaccess.replace(new RegExp(`${esc(L_BEGIN)}[\\s\\S]*?${esc(L_END)}`), () => legacyBlock) : htaccess.replace("RewriteEngine On\n", () => `RewriteEngine On\n${legacyBlock}\n`);
writeFileSync("public/.htaccess", htaccess);

const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as { redirects: Record<string, unknown>[] };
const fixed = vercel.redirects.filter((r) => !("statusCode" in r) || r["source"] === "/products/modular-operation-theatre/hospital-modular-ot");
const next = [...fixed, ...legacy.map(([from, to]) => ({ source: legacyVercelSource(from), destination: to, statusCode: 301 })), ...redirects.map((r) => ({ source: r.from, destination: r.to, statusCode: r.code }))];
if (JSON.stringify(next) !== JSON.stringify(vercel.redirects)) writeFileSync("vercel.json", `${JSON.stringify({ ...vercel, redirects: next }, null, 2)}\n`);
console.log(paths.length, "pages,", redirects.length, "dashboard redirects");
