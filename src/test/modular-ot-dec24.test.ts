import { describe, expect, it } from "vitest";
import { pageSeo } from "@/data/page-seo";
import { locations } from "@/data/locations";
import { otCities } from "@/data/cities";
import { locationHeadTitle, locationTitle } from "@/components/site/LocationPage";
import { otIntro, otFaqs, otSuppliersIndia, otMainStates, whyUnicareOt, otPageAnchor, otPageAnchors } from "@/data/modular-ot-keywords";
import { sitemapEntries } from "@/lib/sitemap";

const path = "/products/modular-operation-theatre";
const words = (t: string) => t.split(/\s+/).filter(Boolean);

describe("Modular OT target page brief (Dec 24)", () => {
  it("uses the requested title, description and H1", () => {
    expect(pageSeo[path]?.title).toBe("Modular Operation Theatre Manufacturers & Suppliers in India | Unicare");
    expect(pageSeo[path]?.description).toBe("Unicare Medical Solutions – modular operation theatre manufacturers & modular OT suppliers in India. Design, manufacturing, installation. Get a quote.");
    expect(pageSeo[path]?.description?.length).toBeLessThanOrEqual(155);
    expect(pageSeo[path]?.h1).toBe("Modular Operation Theatre Manufacturers & Suppliers in India");
  });
  it("has the three keywords in the first 100 words", () => {
    const first = words(otIntro).slice(0, 100).join(" ").toLowerCase();
    for (const k of ["modular operation theatre manufacturers", "modular ot suppliers", "modular ot manufacturer "]) expect(first).toContain(k);
  });
  it("has a supplier section of about 200 words linking six real state pages, and 5–6 reasons", () => {
    const n = words(otSuppliersIndia.join(" ")).length;
    expect(n).toBeGreaterThanOrEqual(170);
    expect(n).toBeLessThanOrEqual(230);
    expect(otMainStates).toHaveLength(6);
    for (const s of otMainStates) expect(locations.some((l) => l.slug === s)).toBe(true);
    expect(whyUnicareOt.length).toBeGreaterThanOrEqual(5);
    expect(whyUnicareOt.length).toBeLessThanOrEqual(6);
  });
  it("includes the four requested questions once each", () => {
    for (const q of ["Who are the leading modular operation theatre manufacturers in India?", "Do you supply modular OT across India?", "What does a modular OT supplier provide?", "How long does modular OT installation take?"])
      expect(otFaqs.filter((f) => f.q === q)).toHaveLength(1);
  });
  it("uses the long state title on all 24 state pages, within 60 characters, without the India phrase", () => {
    expect(locations).toHaveLength(24);
    for (const l of locations) {
      const t = locationHeadTitle("modular-operation-theatre", l);
      const base = `Modular Operation Theatre Manufacturers in ${l.name}`;
      expect(t.length).toBeLessThanOrEqual(60);
      expect(t).toBe(base.length + 10 > 60 ? base : `${base} | Unicare`);
      expect(t).not.toContain("Manufacturers & Suppliers in India");
      expect(locationTitle("modular-operation-theatre", l)).toBe(`${l.name} Modular OT Manufacturers`); // H1 unchanged
    }
    expect(locationHeadTitle("modular-operation-theatre", locations.find((l) => l.slug === "goa")!)).toBe("Modular Operation Theatre Manufacturers in Goa | Unicare");
  });
  it("varies the anchor across state and city pages", () => {
    expect(new Set(locations.map((_, i) => otPageAnchor(i)))).toEqual(new Set(otPageAnchors));
    expect(new Set(otCities.map((_, i) => otPageAnchor(i)))).toEqual(new Set(otPageAnchors));
  });
  it("dates the target page in the sitemap", () => {
    expect(sitemapEntries().find((e) => e.path === path)?.lastmod).toBe("2026-12-24");
  });
});
