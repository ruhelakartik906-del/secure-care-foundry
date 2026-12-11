import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { AdminPage, AdminsOnly, Pill, liveNote, td, th } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { errorText, must } from "@/lib/admin/cms";
import { isValidRedirect } from "@/lib/cms/redirects";
import { staticPaths } from "@/lib/static-pages";

export const Route = createFileRoute("/admin/_panel/redirects")({ component: Redirects, errorComponent: () => <AdminError /> });

const query = { queryKey: ["admin", "redirects"], queryFn: async () => must(await supabase.from("redirects").select("*").order("created_at", { ascending: false }), "Loading redirects") };
const blank = { id: "", from_path: "", to_path: "", status_code: 301 };

function Redirects() {
  const { admin } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const list = useQuery({ ...query, enabled: admin.isAdmin });
  const [form, setForm] = useState(blank);
  if (!admin.isAdmin) return <AdminPage title="Redirects"><AdminsOnly /></AdminPage>;
  const refresh = () => queryClient.invalidateQueries({ queryKey: query.queryKey });
  async function run(work: () => Promise<unknown>, done: string) {
    try { await work(); await refresh(); toast.success(done); } catch (error) { toast.error(errorText(error)); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const from = form.from_path.trim().replace(/(.)\/+$/, "$1");
    const to = form.to_path.trim();
    if (!isValidRedirect(from, to)) return void toast.error("Use addresses like /old-page and /new-page (letters, numbers and dashes only). The two must be different.");
    if (staticPaths().includes(from)) return void toast.error("That address is a live page of the website. A redirect cannot replace a live page.");
    const values = { from_path: from, to_path: to, status_code: form.status_code };
    await run(async () => {
      if (form.id) must(await supabase.from("redirects").update(values).eq("id", form.id), "Saving the redirect");
      else must(await supabase.from("redirects").insert({ ...values, enabled: true }), "Adding the redirect");
      setForm(blank);
    }, form.id ? "Redirect saved" : "Redirect added");
  }
  return (
    <AdminPage title="Redirects" intro={`Send visitors and Google from an old address to a new one. ${liveNote}`}>
      <form onSubmit={save} className="grid gap-3 border border-border bg-card p-4 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
        <div><label htmlFor="r-from" className={adminLabel}>Old address</label><input id="r-from" placeholder="/old-page" value={form.from_path} onChange={(e) => setForm({ ...form, from_path: e.target.value })} className={adminField} /></div>
        <div><label htmlFor="r-to" className={adminLabel}>New address</label><input id="r-to" placeholder="/new-page" value={form.to_path} onChange={(e) => setForm({ ...form, to_path: e.target.value })} className={adminField} /></div>
        <div><label htmlFor="r-code" className={adminLabel}>Type</label><select id="r-code" value={form.status_code} onChange={(e) => setForm({ ...form, status_code: Number(e.target.value) })} className={adminField}><option value={301}>301 permanent</option><option value={302}>302 temporary</option></select></div>
        <div className="flex gap-2"><Button type="submit" className="rounded-sm">{form.id ? "Save redirect" : "Add redirect"}</Button>{form.id ? <Button type="button" variant="outline" className="rounded-sm" onClick={() => setForm(blank)}>Cancel</Button> : null}</div>
      </form>
      {list.isError ? <div className="mt-4"><AdminError /></div> : null}
      {list.data?.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No redirects yet.</p> : null}
      {list.data?.length ? (
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/50"><tr><th className={th}>Old address</th><th className={th}>New address</th><th className={th}>Type</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
            <tbody className="divide-y divide-border">
              {list.data.map((row) => (
                <tr key={row.id}>
                  <td className={`${td} break-all`}>{row.from_path}</td><td className={`${td} break-all`}>{row.to_path}</td><td className={td}>{row.status_code}</td>
                  <td className={td}>{row.enabled ? <Pill tone="green">On</Pill> : <Pill tone="grey">Off</Pill>}</td>
                  <td className={td}><div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => run(async () => must(await supabase.from("redirects").update({ enabled: !row.enabled }).eq("id", row.id), "Updating the redirect"), row.enabled ? "Redirect switched off" : "Redirect switched on")}>{row.enabled ? "Switch off" : "Switch on"}</Button>
                    <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => setForm({ id: row.id, from_path: row.from_path, to_path: row.to_path, status_code: row.status_code })}>Edit</Button>
                    <Button type="button" size="sm" variant="outline" className="rounded-sm text-destructive" onClick={() => { if (window.confirm(`Delete the redirect from ${row.from_path}?`)) void run(async () => must(await supabase.from("redirects").delete().eq("id", row.id), "Deleting the redirect"), "Redirect deleted"); }}>Delete</Button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
