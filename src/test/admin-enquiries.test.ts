import { describe, expect, it } from "vitest";
import { buildEnquiryRow } from "@/lib/enquiry-save";
import { countByProduct, enquiriesToCsv, enquiryCounts, filterEnquiries, type Enquiry } from "@/lib/admin/enquiries";
import { readFileSync } from "node:fs";

const at = (iso: string) => ({ created_at: iso });

describe("stored enquiries", () => {
  it("saves a website enquiry as new with its page, referrer and UTM tags", () => {
    const row = buildEnquiryRow(
      { name: " Dr Rao ", phone: "+91 98765 43210", product: "Modular Operation Theatre", email: "", city: "Agra", message: "Need 2 OTs" },
      { source: "home", pageUrl: "https://www.unicaremedicalsolutions.com/contact?x=1", tracking: { referrer: "https://google.com/", utm_source: "google", utm_campaign: "ot", landing_page: "/" } },
    );
    expect(row).toMatchObject({ status: "new", name: "Dr Rao", phone: "+91 98765 43210", email: null, city: "Agra", product: "Modular Operation Theatre", message: "Need 2 OTs", page_url: "https://www.unicaremedicalsolutions.com/contact?x=1", referrer: "https://google.com/", utm_source: "google", utm_campaign: "ot", utm_medium: null });
    expect(row).not.toHaveProperty("internal_notes");
  });

  it("keeps the FormSubmit email and saves the copy independently", () => {
    const form = readFileSync("src/components/site/EnquiryFormContent.tsx", "utf8");
    expect(form).toContain("https://formsubmit.co/ajax/unicaremedical2023@gmail.com");
    expect(form).toContain("Promise.allSettled([sendEmail(), saveCopy])");
  });
});

describe("admin dashboard numbers", () => {
  // Thursday 10 December 2026, 10:00 IST
  const now = new Date("2026-12-10T04:30:00Z");
  const rows = [at("2026-12-09T18:30:00Z"), at("2026-12-09T18:29:59Z"), at("2026-12-06T18:30:00Z"), at("2026-12-06T18:29:00Z"), at("2026-11-30T18:30:00Z"), at("2026-11-30T18:29:00Z")];
  it("counts today, this week (from Monday) and this month in Indian time", () => {
    expect(enquiryCounts(rows, now)).toEqual({ today: 1, week: 3, month: 5 });
  });
  it("groups enquiries by product, largest first", () => {
    expect(countByProduct([{ product: "OT Pendant" }, { product: "Pass Box" }, { product: "OT Pendant" }, { product: null }])).toEqual([{ product: "OT Pendant", count: 2 }, { product: "Not specified", count: 1 }, { product: "Pass Box", count: 1 }]);
  });
});

describe("enquiry list", () => {
  const base = { email: null, city: null, company: null };
  const rows = [
    { ...base, created_at: "2026-12-09T18:30:00Z", name: "Asha", phone: "111111", product: "Pass Box", status: "new" as const, city: "Agra" },
    { ...base, created_at: "2026-12-08T10:00:00Z", name: "Vikram", phone: "222222", product: "OT Pendant", status: "contacted" as const },
  ];
  it("filters by status, product, search text and Indian date range", () => {
    expect(filterEnquiries(rows, { status: "contacted" }).map((r) => r.name)).toEqual(["Vikram"]);
    expect(filterEnquiries(rows, { product: "Pass Box" }).map((r) => r.name)).toEqual(["Asha"]);
    expect(filterEnquiries(rows, { q: "agra" }).map((r) => r.name)).toEqual(["Asha"]);
    expect(filterEnquiries(rows, { from: "2026-12-10" }).map((r) => r.name)).toEqual(["Asha"]);
    expect(filterEnquiries(rows, { to: "2026-12-09" }).map((r) => r.name)).toEqual(["Vikram"]);
  });
  it("exports CSV with quotes escaped and formulas neutralised", () => {
    const csv = enquiriesToCsv([{ created_at: "2026-12-08T10:00:00Z", status: "new", name: '=HYPERLINK("x")', phone: "+91 98765 43210" } as unknown as Enquiry]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"+91 98765 43210"');
  });
});

describe("admin section stays out of search", () => {
  it("is blocked in robots.txt and absent from the sitemap", () => {
    expect(readFileSync("public/robots.txt", "utf8")).toContain("Disallow: /admin");
    expect(readFileSync("public/sitemap.xml", "utf8")).not.toContain("/admin");
  });
});
