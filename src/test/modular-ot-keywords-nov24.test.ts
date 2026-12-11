import { describe, expect, it } from "vitest";
import { blogs } from "@/data/blogs";
import { otIntro, otDefinition, otFaqs, delhiIntro, ghaziabadWhy } from "@/data/modular-ot-keywords";
import { otAnchor } from "@/components/site/ResourcePage";
import { compliance, comparisons } from "@/data/resources";

const words = (t: string) => t.split(/\s+/).filter(Boolean);
const count = (t: string, k: string) => t.toLowerCase().split(k.toLowerCase()).length - 1;

describe("Modular OT keyword brief (Nov 24)", () => {
  it("uses each main keyword once in the first 100 words of the main page", () => {
    const first = words(otIntro).slice(0, 100).join(" ");
    expect(count(first, "modular operation theatre manufacturers")).toBe(1);
    expect(count(first, "modular OT suppliers")).toBe(1);
  });
  it("opens with a roughly 50-word definition and has 6 FAQs", () => {
    expect(words(otDefinition).length).toBeGreaterThanOrEqual(45);
    expect(words(otDefinition).length).toBeLessThanOrEqual(55);
    expect(otFaqs).toHaveLength(6);
  });
  it("starts the Delhi intro with the requested phrase", () => {
    expect(delhiIntro.startsWith("Modular operation theatre manufacturers in Delhi")).toBe(true);
  });
  it("names the six Ghaziabad areas", () => {
    expect(ghaziabadWhy.areas).toEqual(["Indirapuram", "Vaishali", "Raj Nagar", "Kaushambi", "Hapur", "Modinagar"]);
  });
  it("links every blog post to the main modular OT page with a requested anchor", () => {
    for (const b of blogs) {
      const text = b.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]).join(" ");
      expect(text).toMatch(/\[(modular operation theatre manufacturers|modular OT suppliers)\]\(\/products\/modular-operation-theatre\)/);
    }
  });
  it("varies the anchor across guide pages", () => {
    const anchors = new Set([...compliance, ...comparisons].map((r) => otAnchor(r.slug)));
    expect(anchors).toEqual(new Set(["modular operation theatre manufacturers", "modular OT suppliers"]));
  });
  it("gives both new posts 1,200+ words and FAQs", () => {
    for (const slug of ["modular-operation-theatre-complete-guide-indian-hospitals", "how-to-choose-modular-ot-manufacturer-delhi-ncr"]) {
      const b = blogs.find((x) => x.slug === slug);
      const text = (b?.sections ?? []).flatMap((s) => [s.heading ?? "", ...s.paragraphs, ...(s.bullets ?? [])]).join(" ").replace(/\]\([^)]*\)/g, "]");
      expect(words(text).length).toBeGreaterThanOrEqual(1200);
      expect(b?.faqs?.length).toBeGreaterThanOrEqual(4);
    }
  });
});
