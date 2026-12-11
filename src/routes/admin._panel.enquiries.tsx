import { useMemo, useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { ENQUIRY_STATUSES, enquiriesQuery, enquiriesToCsv, filterEnquiries, formatIst, statusLabel, type Enquiry, type EnquiryFilters, type EnquiryStatus } from "@/lib/admin/enquiries";

const FILTER_KEYS = ["q", "status", "product", "from", "to"] as const;

export const Route = createFileRoute("/admin/_panel/enquiries")({
  validateSearch: (search: Record<string, unknown>): EnquiryFilters => {
    const out: EnquiryFilters = {};
    for (const key of FILTER_KEYS) {
      const value = search[key];
      if (typeof value === "string" && value) out[key] = value.slice(0, 150);
    }
    return out;
  },
  loader: async ({ context }) => {
    // Loaded on demand so public pages never download the backend client.
    const { enquiriesQuery: query } = await import("@/lib/admin/enquiries");
    await context.queryClient.ensureQueryData(query);
  },
  component: EnquiriesPage,
  errorComponent: () => <AdminError />,
  notFoundComponent: () => <AdminError message="This admin page does not exist." />,
});

function EnquiriesPage() {
  const { data } = useSuspenseQuery(enquiriesQuery);
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => filterEnquiries(data, filters), [data, filters]);
  const products = useMemo(() => [...new Set(data.map((row) => row.product ?? "").filter(Boolean))].sort(), [data]);
  const open = data.find((row) => row.id === openId) ?? null;
  const hasFilters = FILTER_KEYS.some((key) => filters[key]);

  const setFilter = (key: (typeof FILTER_KEYS)[number], value: string) =>
    navigate({ to: ".", replace: true, search: (prev) => { const next = { ...prev }; if (value) next[key] = value; else delete next[key]; return next; } });

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([enquiriesToCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `unicare-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-foreground">Enquiries</h1>
        <Button type="button" variant="outline" className="rounded-sm" onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>
      </div>

      <div className="mt-5 grid gap-3 border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div><label className={adminLabel} htmlFor="f-q">Search</label><input id="f-q" type="search" placeholder="Name, phone, email, city" className={adminField} value={filters.q ?? ""} onChange={(e) => setFilter("q", e.target.value)} /></div>
        <div><label className={adminLabel} htmlFor="f-status">Status</label><select id="f-status" className={adminField} value={filters.status ?? ""} onChange={(e) => setFilter("status", e.target.value)}><option value="">All statuses</option>{ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
        <div><label className={adminLabel} htmlFor="f-product">Product</label><select id="f-product" className={adminField} value={filters.product ?? ""} onChange={(e) => setFilter("product", e.target.value)}><option value="">All products</option>{products.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
        <div><label className={adminLabel} htmlFor="f-from">From date</label><input id="f-from" type="date" className={adminField} value={filters.from ?? ""} onChange={(e) => setFilter("from", e.target.value)} /></div>
        <div><label className={adminLabel} htmlFor="f-to">To date</label><input id="f-to" type="date" className={adminField} value={filters.to ?? ""} onChange={(e) => setFilter("to", e.target.value)} /></div>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {rows.length} of {data.length} enquiries
        {hasFilters ? <> · <button type="button" className="text-brand-blue underline-offset-2 hover:underline" onClick={() => navigate({ to: ".", replace: true, search: {} })}>Clear filters</button></> : null}
      </p>

      <div className="mt-2 overflow-x-auto border border-border bg-card">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-border bg-secondary/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>{["Date", "Name", "Phone", "Email", "City", "Product", "Status"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? <tr><td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">{data.length === 0 ? "No enquiries yet." : "No enquiries match these filters."}</td></tr> : rows.map((row) => (
              <tr key={row.id} className="cursor-pointer hover:bg-secondary/40" onClick={() => setOpenId(row.id)}>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{formatIst(row.created_at)}</td>
                <td className="px-3 py-2.5"><button type="button" className="text-left font-medium text-foreground underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); setOpenId(row.id); }}>{row.name}</button></td>
                <td className="whitespace-nowrap px-3 py-2.5">{row.phone}</td>
                <td className="px-3 py-2.5">{row.email ?? "–"}</td>
                <td className="px-3 py-2.5">{row.city ?? "–"}</td>
                <td className="px-3 py-2.5">{row.product ?? "–"}</td>
                <td className="px-3 py-2.5"><StatusBadge status={row.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={open !== null} onOpenChange={(next) => { if (!next) setOpenId(null); }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          {open ? <EnquiryDetail key={open.id} enquiry={open} onRemoved={() => setOpenId(null)} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function StatusBadge({ status }: { status: EnquiryStatus }) {
  const tone = status === "new" ? "bg-accent text-accent-foreground" : status === "converted" ? "bg-primary text-primary-foreground" : status === "closed" ? "bg-muted text-muted-foreground" : "bg-secondary text-secondary-foreground";
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 text-xs font-semibold ${tone}`}>{statusLabel(status)}</span>;
}

function EnquiryDetail({ enquiry, onRemoved }: { enquiry: Enquiry; onRemoved: () => void }) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(enquiry.internal_notes ?? "");
  const [confirming, setConfirming] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: enquiriesQuery.queryKey });

  const update = useMutation({
    mutationFn: async (change: { status?: EnquiryStatus; internal_notes?: string | null; deleted_at?: string }) => {
      const { data, error } = await supabase.from("enquiries").update(change).eq("id", enquiry.id).select("id");
      if (error || data.length === 0) throw new Error("not saved");
    },
    onSuccess: refresh,
    onError: () => toast.error("The change could not be saved. Please try again."),
  });

  const fields: [string, string | null][] = [
    ["Received", formatIst(enquiry.created_at)], ["Name", enquiry.name], ["Hospital / Company", enquiry.company], ["Phone", enquiry.phone], ["Email", enquiry.email],
    ["City", enquiry.city], ["State", enquiry.state], ["Product", enquiry.product], ["Quantity", enquiry.quantity], ["Project type", enquiry.requirement ?? enquiry.project_type],
    ["Message", enquiry.message], ["Preferred contact", enquiry.contact_method], ["Form", enquiry.source], ["Page URL", enquiry.page_url],
  ];
  const tracking: [string, string | null][] = [
    ["Landing page", enquiry.landing_page], ["Referrer", enquiry.referrer], ["UTM source", enquiry.utm_source], ["UTM medium", enquiry.utm_medium], ["UTM campaign", enquiry.utm_campaign],
    ["UTM term", enquiry.utm_term], ["UTM content", enquiry.utm_content], ["Google click ID", enquiry.gclid ?? enquiry.gbraid ?? enquiry.wbraid], ["Facebook click ID", enquiry.fbclid],
  ];
  const list = (items: [string, string | null][]) => (
    <dl className="mt-2 grid grid-cols-[9rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {items.map(([label, value]) => <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap break-words">{value || "–"}</dd></div>)}
    </dl>
  );

  return (
    <div>
      <SheetHeader>
        <SheetTitle>{enquiry.name}</SheetTitle>
        <SheetDescription>Enquiry received {formatIst(enquiry.created_at)}</SheetDescription>
      </SheetHeader>

      <div className="mt-5">
        <label className={adminLabel} htmlFor="detail-status">Status</label>
        <select id="detail-status" className={adminField} value={enquiry.status} disabled={update.isPending}
          onChange={(e) => update.mutate({ status: e.target.value as EnquiryStatus }, { onSuccess: () => toast.success("Status updated.") })}>
          {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-foreground">Details</h3>
      {list(fields)}
      <h3 className="mt-6 text-sm font-semibold text-foreground">Where this enquiry came from</h3>
      {list(tracking)}

      <div className="mt-6">
        <label className={adminLabel} htmlFor="detail-notes">Private notes (never shown to the customer)</label>
        <textarea id="detail-notes" rows={4} maxLength={4000} className={adminField} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button type="button" className="mt-2 rounded-sm" disabled={update.isPending || notes === (enquiry.internal_notes ?? "")}
          onClick={() => update.mutate({ internal_notes: notes.trim() || null }, { onSuccess: () => toast.success("Notes saved.") })}>Save notes</Button>
      </div>

      <div className="mt-8 border-t border-border pt-4">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Remove this enquiry from the list?</span>
            <Button type="button" variant="destructive" className="rounded-sm" disabled={update.isPending}
              onClick={() => update.mutate({ deleted_at: new Date().toISOString() }, { onSuccess: () => { toast.success("Enquiry removed."); onRemoved(); } })}>Yes, remove</Button>
            <Button type="button" variant="outline" className="rounded-sm" onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        ) : <Button type="button" variant="outline" className="rounded-sm text-destructive" onClick={() => setConfirming(true)}>Delete enquiry</Button>}
      </div>
    </div>
  );
}
