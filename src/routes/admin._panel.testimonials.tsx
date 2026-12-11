import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { AdminPage, Pill, liveNote } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { errorText, must } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/testimonials")({ component: Testimonials, errorComponent: () => <AdminError /> });

const query = {
  queryKey: ["admin", "testimonials"],
  queryFn: async () => must(await supabase.from("cms_testimonials").select("*").order("sort_order").order("created_at"), "Loading testimonials"),
};
const blank = { id: "", client_name: "", designation: "", company: "", city: "", testimonial: "" };

function Testimonials() {
  const { admin } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const list = useQuery(query);
  const [form, setForm] = useState<typeof blank | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: query.queryKey });
  async function run(work: () => Promise<unknown>, done: string) {
    try { await work(); await refresh(); toast.success(done); } catch (error) { toast.error(errorText(error)); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) return;
    if (!form.client_name.trim() || !form.testimonial.trim()) return void toast.error("Please enter the client's name and their words.");
    const values = { client_name: form.client_name.trim(), designation: form.designation.trim() || null, company: form.company.trim() || null, city: form.city.trim() || null, testimonial: form.testimonial.trim() };
    await run(async () => {
      if (form.id) must(await supabase.from("cms_testimonials").update(values).eq("id", form.id), "Saving the testimonial");
      else must(await supabase.from("cms_testimonials").insert({ ...values, published: false }), "Adding the testimonial");
      setForm(null);
    }, "Testimonial saved");
  }
  const approved = list.data?.filter((row) => row.published).length ?? 0;
  const field = (key: keyof typeof blank, label: string) => <div><label htmlFor={`t-${key}`} className={adminLabel}>{label}</label><input id={`t-${key}`} value={form?.[key] ?? ""} onChange={(e) => form && setForm({ ...form, [key]: e.target.value })} maxLength={160} className={adminField} /></div>;
  return (
    <AdminPage title="Testimonials" intro={`Only approved testimonials can appear on the website, and the homepage shows the section once at least 3 are approved (now: ${approved}). Add only real client feedback. ${liveNote}`} actions={<Button type="button" className="rounded-sm" onClick={() => setForm(blank)}>Add testimonial</Button>}>
      {form ? (
        <form onSubmit={save} className="mb-6 grid gap-3 border border-border bg-card p-4 sm:grid-cols-2">
          {field("client_name", "Client name")}{field("designation", "Designation (optional)")}{field("company", "Hospital / company (optional)")}{field("city", "City (optional)")}
          <div className="sm:col-span-2"><label htmlFor="t-text" className={adminLabel}>Their words</label><textarea id="t-text" rows={4} value={form.testimonial} onChange={(e) => setForm({ ...form, testimonial: e.target.value })} className={adminField} /></div>
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" className="rounded-sm">Save testimonial</Button><Button type="button" variant="outline" className="rounded-sm" onClick={() => setForm(null)}>Cancel</Button></div>
        </form>
      ) : null}
      {list.isError ? <AdminError /> : null}
      {list.data?.length === 0 ? <p className="text-sm text-muted-foreground">No testimonials yet.</p> : null}
      <ul className="space-y-3">
        {list.data?.map((row) => (
          <li key={row.id} className="border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{row.client_name}<span className="font-normal text-muted-foreground">{[row.designation, row.company, row.city].filter(Boolean).length ? ` · ${[row.designation, row.company, row.city].filter(Boolean).join(", ")}` : ""}</span></p>
              {row.published ? <Pill tone="green">Approved</Pill> : <Pill tone="grey">Hidden</Pill>}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{row.testimonial}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => run(async () => must(await supabase.from("cms_testimonials").update({ published: !row.published }).eq("id", row.id), "Updating the testimonial"), row.published ? "Testimonial hidden" : "Testimonial approved")}>{row.published ? "Hide" : "Approve"}</Button>
              <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => setForm({ id: row.id, client_name: row.client_name, designation: row.designation ?? "", company: row.company ?? "", city: row.city ?? "", testimonial: row.testimonial })}>Edit</Button>
              {admin.isAdmin ? <Button type="button" size="sm" variant="outline" className="rounded-sm text-destructive" onClick={() => { if (window.confirm(`Delete the testimonial from ${row.client_name}?`)) void run(async () => must(await supabase.from("cms_testimonials").delete().eq("id", row.id), "Deleting the testimonial"), "Testimonial deleted"); }}>Delete</Button> : null}
            </div>
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
