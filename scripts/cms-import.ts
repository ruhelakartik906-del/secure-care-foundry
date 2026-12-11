// One-time copy of the built-in website content (src/data) into the dashboard tables, exactly as it is.
// Safe to run again: rows that already exist are never overwritten. Needs the server-side keys from the environment (never stored in code).
// Run: bun scripts/cms-import.ts
import { blogs } from "../src/data/blogs";
import { docsFor, listPages, seoBase, viewOf } from "../src/lib/admin/registry";

const API = process.env["SUPABASE_URL"];
const KEY = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!API || !KEY) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in the environment.");

async function insert(table: string, rows: Record<string, unknown>[]) {
  let added = 0;
  for (let i = 0; i < rows.length; i += 20) {
    const res = await fetch(`${API}/rest/v1/${table}?on_conflict=slug`, {
      method: "POST",
      headers: { apikey: KEY as string, authorization: `Bearer ${KEY}`, "content-type": "application/json", prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify(rows.slice(i, i + 20)),
    });
    if (!res.ok) throw new Error(`${table}: ${res.status} ${(await res.text()).slice(0, 300)}`);
    added += ((await res.json()) as unknown[]).length;
  }
  console.log(`${table}: ${added} added, ${rows.length - added} already there`);
}

const byTable: Record<string, Record<string, unknown>[]> = { cms_pages: [], cms_products: [], cms_locations: [] };
for (const page of listPages()) {
  const data = { docs: Object.fromEntries(docsFor(page.path).map((d) => [d.key, viewOf(d, d.value)])), seo: seoBase(page.path) };
  if (page.table === "cms_pages") byTable["cms_pages"]!.push({ slug: page.slug, content: data, overrides: {} });
  else byTable[page.table]!.push({ slug: page.slug, ...page.defaults, status: "published", data, overrides: {} });
}
for (const [table, rows] of Object.entries(byTable)) await insert(table, rows);

await insert("cms_blog_posts", blogs.filter((b) => b.html === undefined).map((b) => ({
  slug: b.slug, code_slug: b.slug, title: b.title, excerpt: b.excerpt, content: b.sections, category: b.category ?? "", author: b.author ?? "Unicare Medical Solutions Team",
  featured_image_url: b.image ?? null, featured_image_alt: b.imageAlt ?? null, related_product_slugs: b.relatedProducts ?? [], faqs: b.faqs ?? [],
  meta_title: b.metaTitle ?? null, meta_description: b.metaDescription ?? null, canonical_url: b.canonical ?? null, robots_index: !b.noindex,
  status: "published", published_at: `${b.publishedAt}T00:00:00Z`,
})));
