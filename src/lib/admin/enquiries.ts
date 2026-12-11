import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Enquiry = Database["public"]["Tables"]["enquiries"]["Row"];
export type EnquiryStatus = Database["public"]["Enums"]["enquiry_status"];

export const ENQUIRY_STATUSES: readonly EnquiryStatus[] = ["new", "contacted", "qualified", "proposal_sent", "converted", "closed"];
export const statusLabel = (status: string) => status.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const PAGE = 1000;
const MAX_ROWS = 5000;

/** Every enquiry that has not been removed, newest first (admins only, enforced by the database). */
export const enquiriesQuery = queryOptions({
  queryKey: ["admin", "enquiries"],
  staleTime: 30_000,
  queryFn: async (): Promise<Enquiry[]> => {
    const rows: Enquiry[] = [];
    for (let from = 0; from < MAX_ROWS; from += PAGE) {
      const { data, error } = await supabase.from("enquiries").select("*").is("deleted_at", null).order("created_at", { ascending: false }).range(from, from + PAGE - 1);
      if (error) throw new Error("Enquiries could not be loaded.");
      rows.push(...data);
      if (data.length < PAGE) break;
    }
    return rows;
  },
});

// Dashboard periods follow Indian Standard Time, whatever the viewer's device is set to.
const IST_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function periodStarts(now: Date): { today: number; week: number; month: number } {
  const local = new Date(now.getTime() + IST_MS);
  const today = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - IST_MS;
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  return { today, week: today - daysSinceMonday * DAY_MS, month: Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - IST_MS };
}

type Dated = { created_at: string };
type WithProduct = { product: string | null };

export function enquiryCounts(rows: readonly Dated[], now: Date): { today: number; week: number; month: number } {
  const starts = periodStarts(now);
  const since = (start: number) => rows.filter((row) => Date.parse(row.created_at) >= start).length;
  return { today: since(starts.today), week: since(starts.week), month: since(starts.month) };
}

export function countByProduct(rows: readonly WithProduct[]): { product: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = row.product?.trim() || "Not specified";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].map(([product, count]) => ({ product, count })).sort((a, b) => b.count - a.count || a.product.localeCompare(b.product));
}

export type EnquiryFilters = { q?: string; status?: string; product?: string; from?: string; to?: string };

const istDay = (day: string, end: boolean) => Date.parse(`${day}T${end ? "23:59:59.999" : "00:00:00.000"}+05:30`);

export function filterEnquiries<T extends Pick<Enquiry, "created_at" | "name" | "phone" | "email" | "city" | "company" | "product" | "status">>(rows: readonly T[], filters: EnquiryFilters): T[] {
  const q = filters.q?.trim().toLowerCase();
  const from = filters.from ? istDay(filters.from, false) : NaN;
  const to = filters.to ? istDay(filters.to, true) : NaN;
  return rows.filter((row) => {
    if (filters.status && row.status !== filters.status) return false;
    if (filters.product && (row.product ?? "") !== filters.product) return false;
    const at = Date.parse(row.created_at);
    if (!Number.isNaN(from) && at < from) return false;
    if (!Number.isNaN(to) && at > to) return false;
    if (q && ![row.name, row.phone, row.email, row.city, row.company, row.product].some((v) => v?.toLowerCase().includes(q))) return false;
    return true;
  });
}

export const formatIst = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const CSV_COLUMNS: readonly (keyof Enquiry)[] = ["created_at", "status", "name", "company", "phone", "email", "city", "state", "product", "quantity", "requirement", "message", "contact_method", "source", "page_url", "landing_page", "referrer", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "internal_notes"];

function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  // Stop spreadsheet programs from running a cell as a formula; phone numbers such as +91… stay intact.
  if (/^[=@]/.test(text) || /^[+-](?![\d\s(])/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function enquiriesToCsv(rows: readonly Enquiry[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const row of rows) lines.push(CSV_COLUMNS.map((column) => csvCell(column === "created_at" ? formatIst(row.created_at) : row[column])).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}
