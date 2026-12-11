type SiteShape = {
  name: string; phone: string; phoneHref: string; secondaryPhone: string; secondaryPhoneHref: string; whatsapp: string; email: string;
  officeAddress: string; worksAddress: string; hours: string; googleSiteVerification: string; secondaryEmail: string; gst: string;
  footerText: string; sameAs: string[]; bingVerification: string; ga4Id: string; gtmId: string; metaPixelId: string;
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const telHref = (phone: string) => `tel:+${phone.replace(/\D/g, "")}`;

/** Copies dashboard site settings (database column names) onto the built-in site details. Blank values keep the built-in text. */
export function applySiteSettings(site: SiteShape, s: Record<string, unknown> | null): void {
  if (!s) return;
  const set = (key: Exclude<keyof SiteShape, "sameAs">, column: string) => { const v = text(s[column]); if (v) site[key] = v; };
  set("name", "company_name");
  set("phone", "phone");
  set("secondaryPhone", "secondary_phone");
  set("email", "email");
  set("officeAddress", "office_address");
  set("worksAddress", "works_address");
  set("hours", "working_hours");
  set("googleSiteVerification", "gsc_verification");
  set("footerText", "footer_description");
  const wa = text(s["whatsapp"]).replace(/\D/g, "");
  if (wa) site.whatsapp = wa;
  site.phoneHref = telHref(site.phone);
  site.secondaryPhoneHref = telHref(site.secondaryPhone);
  // Optional fields may also be cleared from the dashboard.
  site.secondaryEmail = text(s["secondary_email"]);
  site.gst = text(s["gst_number"]);
  site.bingVerification = text(s["bing_verification"]);
  site.ga4Id = text(s["ga4_id"]);
  site.gtmId = text(s["gtm_id"]);
  site.metaPixelId = text(s["meta_pixel_id"]);
  const links = s["social_links"];
  site.sameAs = links && typeof links === "object" ? Object.values(links as Record<string, unknown>).map(text).filter((u) => /^https:\/\/[^\s"<>]+$/.test(u)) : [];
}
