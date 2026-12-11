import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { maybe, must } from "@/lib/admin/cms";
import type { PageInfo } from "@/lib/admin/registry";
import type { Override } from "@/lib/cms/paths";

export type OverrideMap = Record<string, Override[]>;

/** Dashboard edits saved for one page (empty when the page still uses its built-in text). */
export async function loadPageOverrides(info: PageInfo): Promise<OverrideMap> {
  const result = info.table === "cms_products" ? await supabase.from("cms_products").select("overrides").eq("slug", info.slug).maybeSingle()
    : info.table === "cms_locations" ? await supabase.from("cms_locations").select("overrides").eq("slug", info.slug).maybeSingle()
    : await supabase.from("cms_pages").select("overrides").eq("slug", info.slug).maybeSingle();
  const row = maybe(result, "Loading the page");
  return (row?.overrides ?? {}) as unknown as OverrideMap;
}

export async function savePageOverrides(info: PageInfo, overrides: OverrideMap, data: unknown): Promise<void> {
  if (info.locked) throw new Error("This page is locked and cannot be edited.");
  const o = overrides as unknown as NonNullable<Json>;
  const d = (data ?? {}) as NonNullable<Json>;
  const dflt = info.defaults;
  if (info.table === "cms_products") {
    must(await supabase.from("cms_products").upsert({ slug: info.slug, name: dflt["name"] ?? info.title, short_name: dflt["short_name"] ?? info.title, category: dflt["category"] ?? "", status: "published", overrides: o, data: d }, { onConflict: "slug" }), "Saving the page");
  } else if (info.table === "cms_locations") {
    must(await supabase.from("cms_locations").upsert({ slug: info.slug, title: dflt["title"] ?? info.title, state: dflt["state"] ?? "", city: dflt["city"] ?? null, product_slug: dflt["product_slug"] ?? "", status: "published", overrides: o, data: d }, { onConflict: "slug" }), "Saving the page");
  } else {
    must(await supabase.from("cms_pages").upsert({ slug: info.slug, overrides: o, content: d }, { onConflict: "slug" }), "Saving the page");
  }
}

/** Paths of pages that have dashboard edits. */
export async function editedPages(): Promise<Set<string>> {
  const [pages, products, locations] = await Promise.all([
    supabase.from("cms_pages").select("slug").eq("edited", true),
    supabase.from("cms_products").select("slug").eq("edited", true),
    supabase.from("cms_locations").select("slug").eq("edited", true),
  ]);
  return new Set([...(pages.data ?? []).map((r) => r.slug), ...(products.data ?? []).map((r) => `/products/${r.slug}`), ...(locations.data ?? []).map((r) => r.slug)]);
}

export type LiveSeo = { title: string; description: string; canonical: string; h1: string };
/** Title, description, canonical and H1 exactly as the page shows them on this website right now. */
export async function fetchLiveSeo(path: string): Promise<LiveSeo> {
  const empty = { title: "", description: "", canonical: "", h1: "" };
  try {
    const response = await fetch(path, { headers: { accept: "text/html" } });
    if (!response.ok) return empty;
    const doc = new DOMParser().parseFromString(await response.text(), "text/html");
    return {
      title: doc.querySelector("title")?.textContent?.trim() ?? "",
      description: doc.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() ?? "",
      canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href")?.trim() ?? "",
      h1: doc.querySelector("h1")?.textContent?.trim() ?? "",
    };
  } catch {
    return empty;
  }
}
