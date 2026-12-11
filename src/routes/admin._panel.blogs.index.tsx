import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField } from "@/components/admin/AuthCard";
import { AdminPage, Pill, liveNote, td, th } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { blogState, errorText, formatWhen, must, type BlogState } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/blogs/")({ component: BlogList, errorComponent: () => <AdminError /> });

const query = {
  queryKey: ["admin", "blogs"],
  queryFn: async () => must(await supabase.from("cms_blog_posts").select("id, slug, title, status, published_at, updated_at, category, author").is("deleted_at", null).order("updated_at", { ascending: false }), "Loading blog posts"),
};
const tones: Record<BlogState, "green" | "amber" | "grey"> = { published: "green", scheduled: "amber", draft: "grey" };
const names: Record<BlogState, string> = { published: "Published", scheduled: "Scheduled", draft: "Draft" };

function BlogList() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const posts = useQuery(query);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("all");
  const needle = search.trim().toLowerCase();
  const rows = (posts.data ?? []).filter((row) => (state === "all" || blogState(row) === state) && (!needle || row.title.toLowerCase().includes(needle) || row.slug.includes(needle)));

  async function duplicate(id: string) {
    try {
      const source = must(await supabase.from("cms_blog_posts").select("*").eq("id", id).single(), "Copying the post");
      const { id: _id, created_at: _c, updated_at: _u, edited: _e, code_slug: _s, deleted_at: _d, published: _p, ...rest } = source;
      const copy = must(await supabase.from("cms_blog_posts").insert({ ...rest, title: `${source.title} (copy)`, slug: `${source.slug}-copy-${Date.now().toString(36)}`, status: "draft", published_at: null }).select("id").single(), "Copying the post");
      await queryClient.invalidateQueries({ queryKey: query.queryKey });
      toast.success("Copy created as a draft");
      await navigate({ to: "/admin/blogs/$id", params: { id: copy.id } });
    } catch (error) { toast.error(errorText(error)); }
  }
  async function remove(id: string, title: string) {
    if (!window.confirm(`Move "${title}" to trash? It is removed from the website at the next publish.`)) return;
    try {
      must(await supabase.from("cms_blog_posts").update({ deleted_at: new Date().toISOString(), status: "draft" }).eq("id", id), "Deleting the post");
      await queryClient.invalidateQueries({ queryKey: query.queryKey });
      toast.success("Post moved to trash");
    } catch (error) { toast.error(errorText(error)); }
  }
  return (
    <AdminPage title="Blogs" intro={liveNote} actions={<Button asChild className="rounded-sm"><Link to="/admin/blogs/$id" params={{ id: "new" }}>New post</Link></Button>}>
      <div className="flex flex-wrap gap-3">
        <div className="min-w-56 flex-1 sm:max-w-md"><label htmlFor="blog-search" className="sr-only">Search posts</label><input id="blog-search" type="search" placeholder="Search by title" value={search} onChange={(e) => setSearch(e.target.value)} className={adminField} /></div>
        <div><label htmlFor="blog-state" className="sr-only">Status</label><select id="blog-state" value={state} onChange={(e) => setState(e.target.value)} className={adminField}><option value="all">All statuses</option><option value="draft">Draft</option><option value="published">Published</option><option value="scheduled">Scheduled</option></select></div>
      </div>
      {posts.isError ? <div className="mt-4"><AdminError /></div> : null}
      {posts.data && rows.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No posts match.</p> : null}
      {rows.length ? (
        <div className="mt-4 overflow-x-auto border border-border bg-card">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/50"><tr><th className={th}>Title</th><th className={th}>Status</th><th className={th}>Publish date</th><th className={th}>Last saved</th><th className={th}>Actions</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const s = blogState(row);
                return (
                  <tr key={row.id}>
                    <td className={td}><Link to="/admin/blogs/$id" params={{ id: row.id }} className="font-medium text-foreground hover:text-brand-blue">{row.title}</Link><p className="break-all text-xs text-muted-foreground">/blogs/{row.slug}</p></td>
                    <td className={td}><Pill tone={tones[s]}>{names[s]}</Pill></td>
                    <td className={`${td} whitespace-nowrap`}>{formatWhen(row.published_at)}</td>
                    <td className={`${td} whitespace-nowrap`}>{formatWhen(row.updated_at)}</td>
                    <td className={td}><div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="outline" className="rounded-sm"><Link to="/admin/blogs/$id" params={{ id: row.id }}>Edit</Link></Button>
                      <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => duplicate(row.id)}>Duplicate</Button>
                      <Button type="button" size="sm" variant="outline" className="rounded-sm text-destructive" onClick={() => remove(row.id, row.title)}>Delete</Button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
