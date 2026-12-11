import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { AdminPage, td, th } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { errorText, must, slugify } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/categories")({ component: Categories, errorComponent: () => <AdminError /> });

export const categoriesQuery = {
  queryKey: ["admin", "categories"],
  queryFn: async () => must(await supabase.from("blog_categories").select("id, name, slug, sort_order").order("sort_order").order("name"), "Loading categories"),
};

function Categories() {
  const { admin } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const list = useQuery(categoriesQuery);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: categoriesQuery.queryKey });
  async function run(work: () => Promise<unknown>, done: string) {
    try { await work(); await refresh(); toast.success(done); } catch (error) { toast.error(errorText(error)); }
  }
  return (
    <AdminPage title="Blog categories" intro="Categories group blog posts in the dashboard.">
      <form className="flex max-w-xl items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; void run(async () => { must(await supabase.from("blog_categories").insert({ name: name.trim(), slug: slugify(name) }), "Adding the category"); setName(""); }, "Category added"); }}>
        <div className="flex-1"><label htmlFor="category-name" className={adminLabel}>New category name</label><input id="category-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={adminField} /></div>
        <Button type="submit" className="rounded-sm">Add category</Button>
      </form>
      {list.isError ? <div className="mt-4"><AdminError /></div> : null}
      <div className="mt-6 overflow-x-auto border border-border bg-card">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50"><tr><th className={th}>Name</th><th className={th}>Address part</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {list.data?.map((row) => (
              <tr key={row.id}>
                <td className={td}>{editing?.id === row.id ? <input aria-label="Category name" value={editing.name} onChange={(e) => setEditing({ id: row.id, name: e.target.value })} className={adminField} /> : row.name}</td>
                <td className={`${td} text-muted-foreground`}>{row.slug}</td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    {editing?.id === row.id ? <>
                      <Button type="button" size="sm" className="rounded-sm" onClick={() => { const next = editing.name.trim(); if (!next) return; void run(async () => { must(await supabase.from("blog_categories").update({ name: next }).eq("id", row.id), "Renaming the category"); if (next !== row.name) must(await supabase.from("cms_blog_posts").update({ category: next }).eq("category", row.name), "Updating posts"); setEditing(null); }, "Category renamed"); }}>Save</Button>
                      <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => setEditing(null)}>Cancel</Button>
                    </> : <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => setEditing({ id: row.id, name: row.name })}>Rename</Button>}
                    {admin.isAdmin ? <Button type="button" size="sm" variant="outline" className="rounded-sm text-destructive" onClick={() => { if (window.confirm(`Delete the category "${row.name}"? Posts keep their text but lose this category label.`)) void run(async () => must(await supabase.from("blog_categories").delete().eq("id", row.id), "Deleting the category"), "Category deleted"); }}>Delete</Button> : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  );
}
