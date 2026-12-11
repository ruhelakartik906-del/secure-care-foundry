import type { Database } from "@/integrations/supabase/types";

export type EnquiryInsert = Database["public"]["Tables"]["enquiries"]["Insert"];

export type EnquiryFormValues = {
  name: string;
  phone: string;
  product: string;
  company?: string | undefined;
  email?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  quantity?: string | undefined;
  requirement?: string | undefined;
  message?: string | undefined;
  contact_method?: string | undefined;
};

export type EnquiryContext = {
  source: string;
  pageUrl: string;
  tracking: Partial<Record<string, string | null>>;
};

const TRACKING = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid", "fbp", "fbc"] as const;

const clean = (value: string | null | undefined, max: number) => {
  const text = (value ?? "").trim();
  return text ? text.slice(0, max) : null;
};

/** Maps a validated form submission to the stored enquiry; status always starts as "new". */
export function buildEnquiryRow(values: EnquiryFormValues, context: EnquiryContext): EnquiryInsert {
  const row: EnquiryInsert = {
    status: "new",
    source: clean(context.source, 60) ?? "enquiry",
    name: values.name.trim().slice(0, 100),
    phone: values.phone.trim().slice(0, 20),
    company: clean(values.company, 150),
    email: clean(values.email, 255),
    city: clean(values.city, 80),
    state: clean(values.state, 80),
    product: clean(values.product, 150),
    quantity: clean(values.quantity, 50),
    requirement: clean(values.requirement, 300),
    message: clean(values.message, 2000),
    contact_method: clean(values.contact_method, 30),
    page_url: clean(context.pageUrl, 500),
    referrer: clean(context.tracking["referrer"], 500),
    landing_page: clean(context.tracking["landing_page"], 500),
  };
  for (const key of TRACKING) row[key] = clean(context.tracking[key], 300);
  return row;
}

/** Insert-only: visitors can add an enquiry but never read one back. */
export async function saveEnquiry(row: EnquiryInsert): Promise<void> {
  const { supabase } = await import("@/integrations/supabase/client");
  const { error } = await supabase.from("enquiries").insert(row);
  if (error) throw new Error("enquiry was not saved");
}
