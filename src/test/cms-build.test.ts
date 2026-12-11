import { describe, expect, it } from "vitest";
import { applyOverrides, diffDoc } from "@/lib/cms/paths";
import { mergeCmsBlogs } from "@/lib/cms/blogs";
import { activeRedirects } from "@/lib/cms/redirects";
import { isLockedDoc } from "@/lib/cms/apply";
import { applySiteSettings } from "@/lib/cms/site-settings";
import { sitemapXml } from "@/lib/sitemap";
import { blogs } from "@/data/blogs";
import { site } from "@/data/site";

describe("dashboard content at build time", () => {
  it("leaves built-in content untouched when the dashboard has no edits", () => {
    const doc = { a: "one", list: [{ q: "x" }] };
    applyOverrides(doc, []);
    expect(doc).toEqual({ a: "one", list: [{ q: "x" }] });
    const copy = { ...site };
    applySiteSettings(copy, null);
    expect(copy).toEqual(site);
  });

  it("applies exactly the edited fields", () => {
    const base = { a: "one", list: [{ q: "x" }, { q: "y" }] };
    const edits = diffDoc(base, { a: "one", list: [{ q: "x" }, { q: "changed" }] });
    expect(edits).toEqual([[["list", 1, "q"], "changed"]]);
    applyOverrides(base, edits);
    expect(base.list[1]?.q).toBe("changed");
  });

  it("never applies dashboard edits to the Laminar Air Flow page", () => {
    expect(isLockedDoc("product:laminar-air-flow")).toBe(true);
    expect(isLockedDoc("seo:/products/laminar-air-flow")).toBe(true);
    expect(isLockedDoc("product:pass-box")).toBe(false);
  });

  it("adds published dashboard posts, replaces edited ones and drops removed ones", () => {
    type Post = { slug: string; publishedAt: string; sections: unknown[]; html?: string };
    const code: Post[] = [{ slug: "a", publishedAt: "2026-01-01", sections: [] }, { slug: "b", publishedAt: "2026-01-02", sections: [] }];
    const merged = mergeCmsBlogs(code, { posts: [{ slug: "new", publishedAt: "2026-02-01", sections: [], html: "<p>x</p>" }], removed: ["b"] });
    expect(merged.map((p) => p.slug)).toEqual(["new", "a"]);
  });

  it("lists every published blog post in sitemap.xml", () => {
    const xml = sitemapXml();
    for (const post of blogs.filter((b) => !b.noindex)) expect(xml).toContain(`/blogs/${post.slug}</loc>`);
    expect(xml).not.toContain("/admin");
  });

  it("never lets a redirect replace a live page or touch /admin", () => {
    const list = [{ from: "/about", to: "/contact", code: 301 }, { from: "/old", to: "/about", code: 302 }, { from: "/admin/x", to: "/", code: 301 }];
    expect(activeRedirects(["/about"], list)).toEqual([{ from: "/old", to: "/about", code: 302 }]);
  });
});
