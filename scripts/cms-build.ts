// Runs once at the start of every production build (from vite.config.ts):
// pulls the published dashboard content into src/data/cms/*.json, copies dashboard images into public/cms-media,
// then regenerates the page list, sitemap.xml, robots.txt and redirect rules.
// If the database cannot be reached, the files already in the project are kept, so a build can never break the site.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";

const API = process.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"] || "https://kaylsntpidnavsrpywhq.supabase.co";
// Publishable (public) key: it can only read what the database marks as published.
const KEY = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_TT8wPS3JuhGkAMt8ve4DYA_Uo2pBlo5";
// Published dashboard images come from the app's own checked link; the image library itself is private.
const MEDIA_ORIGIN = (process.env["CMS_MEDIA_ORIGIN"] || "https://secure-care-foundry.lovable.app").replace(/\/+$/, "");
const DIR = "src/data/cms";
const write = (name: string, value: unknown) => writeFileSync(`${DIR}/${name}.json`, `${JSON.stringify(value)}\n`);

type Snapshot = { blogs: Record<string, unknown>[]; removedBlogs: string[]; overrides: Record<string, unknown>[]; pageDates: Record<string, string>; settings: Record<string, unknown> | null; testimonials: unknown[]; redirects: unknown[] };

async function cleanHtml(html: string): Promise<string> {
  try {
    const sanitize = (await import("sanitize-html")).default;
    return sanitize(html, {
      allowedTags: ["h2", "h3", "h4", "p", "br", "strong", "b", "em", "i", "u", "s", "blockquote", "ul", "ol", "li", "a", "img", "table", "thead", "tbody", "tr", "th", "td", "hr", "code", "pre"],
      allowedAttributes: { a: ["href", "title", "target", "rel"], img: ["src", "alt", "title", "width", "height", "loading"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"] },
      allowedSchemes: ["https", "mailto", "tel"],
      allowedSchemesAppliedToAttributes: ["href", "src"],
      allowProtocolRelative: false,
      transformTags: { img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }) },
    });
  } catch {
    // Without the sanitiser, keep text only.
    return html.replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "").replace(/<(?!\/?(h2|h3|p|ul|ol|li|strong|em|br)\b)[^>]*>/gi, "").replace(/<(\w+)\s[^>]*>/g, "<$1>");
  }
}

async function pull(): Promise<boolean> {
  const res = await fetch(`${API}/rest/v1/rpc/cms_public_snapshot`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`database answered ${res.status}`);
  const snap = (await res.json()) as Snapshot;
  if (!snap || !Array.isArray(snap.blogs) || !Array.isArray(snap.overrides) || !Array.isArray(snap.redirects) || !Array.isArray(snap.testimonials)) throw new Error("unexpected answer");

  for (const post of snap.blogs) if (typeof post["html"] === "string" && post["html"].trim()) post["html"] = await cleanHtml(post["html"]); else delete post["html"];

  const overrides: Record<string, unknown[]> = {};
  for (const row of snap.overrides) for (const [key, list] of Object.entries(row ?? {})) {
    if (!Array.isArray(list)) continue;
    (overrides[key] ??= []).push(...list.filter((entry) => Array.isArray(entry) && entry.length === 2 && Array.isArray(entry[0])));
  }
  const sorted = Object.fromEntries(Object.keys(overrides).sort().filter((key) => overrides[key]!.length).map((key) => [key, overrides[key]]));

  // Dashboard images are copied onto the website's own domain.
  const text = JSON.stringify(snap);
  const media = [...new Set([...text.matchAll(/\/cms-media\/([A-Za-z0-9/_.-]+\.(?:webp|png|jpe?g|gif))/g)].map((m) => m[1] as string))].filter((p) => !p.includes(".."));
  for (const path of media) {
    const target = `public/cms-media/${path}`;
    if (existsSync(target)) continue;
    try {
      const file = await fetch(`${MEDIA_ORIGIN}/api/public/cms-media/${path}`, { signal: AbortSignal.timeout(30_000) });
      if (!file.ok) throw new Error(String(file.status));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, Buffer.from(await file.arrayBuffer()));
    } catch (error) {
      console.warn(`[cms] image ${path} could not be copied: ${String(error)}`);
    }
  }

  write("blogs", { posts: snap.blogs, removed: snap.removedBlogs ?? [] });
  write("overrides", sorted);
  write("settings", { settings: snap.settings ?? null, pageDates: snap.pageDates ?? {} });
  write("testimonials", snap.testimonials);
  write("redirects", snap.redirects);
  write("build", { builtAt: new Date().toISOString(), source: "database" });
  return true;
}

export async function prepareCms(): Promise<void> {
  if (process.env["CMS_PREPARED"]) return;
  process.env["CMS_PREPARED"] = "1";
  if (!process.env["CMS_SKIP_PULL"]) {
    try {
      await pull();
      console.log("[cms] published dashboard content pulled");
    } catch (error) {
      console.warn(`[cms] database not reachable (${String(error)}); building with the content already in the project`);
    }
  }
  // Page list, sitemap.xml, robots.txt and redirect rules from the content now on disk.
  const tsx = "node_modules/tsx/dist/cli.mjs";
  const run = existsSync(tsx) ? spawnSync(process.execPath, [tsx, "scripts/gen-static.ts"], { stdio: "inherit" }) : spawnSync("bun", ["scripts/gen-static.ts"], { stdio: "inherit" });
  if (run.status !== 0) {
    console.warn("[cms] page list could not be regenerated; adjusting blog pages only");
    const blogs = JSON.parse(readFileSync(`${DIR}/blogs.json`, "utf8")) as { posts: { slug: string }[]; removed: string[] };
    const pages = JSON.parse(readFileSync("prerender-pages.json", "utf8")) as string[];
    const live = new Set(blogs.posts.map((p) => `/blogs/${p.slug}`));
    const gone = new Set(blogs.removed.map((slug) => `/blogs/${slug}`).filter((p) => !live.has(p)));
    const next = [...pages.filter((p) => !gone.has(p) && !live.has(p) && p !== "/page-not-found" && p !== "/admin"), ...live, "/page-not-found", "/admin"];
    writeFileSync("prerender-pages.json", JSON.stringify(next));
  }
}
