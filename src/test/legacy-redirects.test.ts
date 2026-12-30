import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { legacyHtaccessRule, legacyRedirect, legacyRedirects, legacyVercelSource } from "@/lib/legacy-redirects";
import { staticPaths } from "@/lib/static-pages";
import { SITE_URL } from "@/lib/site-url";

const live = new Set(staticPaths());

describe("old website redirects", () => {
  it("sends the old addresses to the pages the company named", () => {
    expect(legacyRedirect("/modular-operation-theatres-manufacturers/")).toBe("/products/modular-operation-theatre");
    expect(legacyRedirect("/product/modular-operation-theatre/feed/")).toBe("/products/modular-operation-theatre");
    expect(legacyRedirect("/laminar-air-flow/")).toBe("/products/laminar-air-flow");
    expect(legacyRedirect("/surgical-scrub-sink-station")).toBe("/products/surgical-scrub-sink-station");
    expect(legacyRedirect("/about-us/")).toBe("/about");
    expect(legacyRedirect("/contact-us-2/")).toBe("/contact");
    for (const from of ["/Home", "/shop/", "/product-category/uncategorized/"]) expect(legacyRedirect(from)).toBe("/");
  });

  it("ignores case and a trailing slash", () => {
    expect(legacyRedirect("/ABOUT-US")).toBe("/about");
    expect(legacyRedirect("/About-Us/")).toBe("/about");
    expect(legacyRedirect("/home")).toBe("/");
  });

  it("only points at live pages and never replaces one", () => {
    for (const [from, to] of Object.entries(legacyRedirects)) {
      expect(live.has(to), `${from} -> ${to}`).toBe(true);
      expect(live.has(from), from).toBe(false);
    }
    for (const path of live) expect(legacyRedirect(path), path).toBeUndefined();
  });

  it("is written as a 301 into the Apache and Vercel rules", () => {
    const htaccess = readFileSync("public/.htaccess", "utf8");
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as { redirects: { source: string; destination: string; statusCode?: number }[] };
    for (const [from, to] of Object.entries(legacyRedirects)) {
      expect(htaccess).toContain(legacyHtaccessRule(from, to, SITE_URL));
      expect(vercel.redirects).toContainEqual({ source: legacyVercelSource(from), destination: to, statusCode: 301 });
    }
  });
});
