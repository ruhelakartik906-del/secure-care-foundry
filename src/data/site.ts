import cmsSettings from "./cms/settings.json";
import { applySiteSettings } from "@/lib/cms/site-settings";
export const site = {
  name: "Unicare Medical Solutions",
  legalName: "Unicare Medical Solutions",
  tagline: "Hospital Infrastructure & Medical Equipment",
  phone: "+91-7678443838",
  phoneHref: "tel:+917678443838",
  secondaryPhone: "+91-7736077740",
  secondaryPhoneHref: "tel:+917736077740",
  whatsapp: "917678443838",
  email: "info@unicaremedicalsolutions.com",
  officeAddress: "357, Malkhan Singh Complex, Opp. Ambedkar Bhawan, Dasna Road, Ghaziabad – 201001, U.P., India",
  worksAddress: "Plot No. B/260, Adarsh Nagar, Subedar Colony, Ballabhgarh, District Faridabad – 121004, Haryana, India",
  hours: "Mon – Sat, 9:30 AM – 6:30 PM",
  // Google Search Console META verification token (company-supplied).
  googleSiteVerification: "phTZI0wt5gLwwAWBg73mqyddsDa3JvrNZil8TfcOk-8",
  // Optional details managed in the admin dashboard; empty until the company fills them in.
  secondaryEmail: "",
  gst: "",
  footerText: "",
  sameAs: [] as string[],
  bingVerification: "",
  ga4Id: "",
  gtmId: "",
  metaPixelId: "",
};

// Site settings saved in the admin dashboard replace the built-in values above when the website is built.
applySiteSettings(site, cmsSettings.settings as Record<string, unknown> | null);

export const whatsappLink = (text = "Hello Unicare Medical Solutions, I would like to enquire about your modular OT and hospital infrastructure solutions.") =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
