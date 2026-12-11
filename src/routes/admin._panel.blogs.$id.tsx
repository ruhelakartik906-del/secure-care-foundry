import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { RichEditor } from "@/components/admin/RichEditor";
import { SeoFields } from "@/components/admin/SeoFields";
import { AdminPage, liveNote } from "@/components/admin/ui";
import type { BlogSection } from "@/data/blogs";
import { products } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { categoriesQuery, displayHtml, errorText, must, sectionsToHtml, signedMediaUrls, mediaPathOf, slugify, storeHtml, type Faq } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/blogs/$id")({ component: BlogEditorPage, errorComponent: () => <AdminError /> });

type Form = {
  title: string; slug: string; excerpt: string; category: string; author: string; image: string; imageAlt: string; html: string; faqs: Faq[]; related: string[];
  metaTitle: string; metaDescription: string; canonical: string; noindex: boolean; publishAt: string; status: "draft" | "published";
};
const blank: Form = { title: "", slug: "", excerpt: "", category: "", author: "Unicare Medical Solutions Team", image: "", imageAlt: "", html: "", faqs: [], related: [], metaTitle: "", metaDescription: "", canonical: "", noindex: false, publishAt: "", status: "draft" };
// <input type="datetime-local"> works in the device's own time zone.
const toLocalInput = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

function BlogEditorPage() {
  const { id } = Route.useParams();
  return <BlogEditor key={id} id={id} />;
}

function BlogEditor({ id }: { id: string }) {
  const { admin } = Route.useRouteContext();
  const isNew = id === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useQuery(categoriesQuery);
  const post = useQuery({
    queryKey: ["admin", "blog", id], enabled: !isNew,
    queryFn: async () => {
      const row = must(await supabase.from("cms_blog_posts").select("*").eq("id", id).maybeSingle(), "Loading the post");
      if (!row) return null;
      const stored = row.content_html ?? sectionsToHtml((Array.isArray(row.content) ? row.content : []) as unknown as BlogSection[]);
      const imagePath = row.featured_image_url ? mediaPathOf(row.featured_image_url) : null;
      return { row, html: await displayHtml(stored), imagePreview: imagePath ? ((await signedMediaUrls([imagePath]))[imagePath] ?? null) : row.featured_image_url };
    },
  });
  const [form, setForm] = useState<Form | null>(isNew ? blank : null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [bodyDirty, setBodyDirty] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [slugAsk, setSlugAsk] = useState(false);

  useEffect(() => {
    if (!post.data || form) return;
    const { row } = post.data;
    setImagePreview(post.data.imagePreview);
    setForm({
      title: row.title, slug: row.slug, excerpt: row.excerpt, category: row.category, author: row.author, image: row.featured_image_url ?? "", imageAlt: row.featured_image_alt ?? "", html: post.data.html,
      faqs: (Array.isArray(row.faqs) ? row.faqs : []) as unknown as Faq[], related: row.related_product_slugs, metaTitle: row.meta_title ?? "", metaDescription: row.meta_description ?? "", canonical: row.canonical_url ?? "",
      noindex: !row.robots_index, publishAt: toLocalInput(row.published_at), status: row.status === "published" ? "published" : "draft",
    });
  }, [post.data, form]);

  if (!isNew && post.isError) return <AdminPage title="Blog post"><AdminError /></AdminPage>;
  if (!isNew && post.data === null) return <AdminPage title="Blog post"><p className="text-sm text-muted-foreground">This post does not exist. <Link to="/admin/blogs" className="text-brand-blue underline">Back to all posts</Link></p></AdminPage>;
  if (!form) return <AdminPage title="Blog post"><p className="text-sm text-muted-foreground">Loading…</p></AdminPage>;
  const original = post.data?.row ?? null;
  const set = (patch: Partial<Form>) => setForm({ ...form, ...patch });
  const wasLive = original?.status === "published";
  const slugChanged = Boolean(original && wasLive && form.slug !== original.slug);

  function check(): string | null {
    if (!form) return "Nothing to save.";
    if (form.title.trim().length < 5) return "Please enter a title.";
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) return "The address may only use small letters, numbers and dashes.";
    if (form.status === "published") {
      if (form.excerpt.trim().length < 20) return "Please write a short excerpt before publishing.";
      if (form.html.replace(/<[^>]+>/g, "").trim().length < 50) return "Please write the article before publishing.";
      if (form.image && !form.imageAlt.trim()) return "Please add alt text for the featured image.";
    }
    if (form.canonical.trim() && !/^(\/|https:\/\/)\S*$/.test(form.canonical.trim())) return "The canonical address must start with / or https://";
    if (form.faqs.some((f) => !f.q.trim() !== !f.a.trim())) return "Each FAQ needs both a question and an answer.";
    return null;
  }

  async function save(withRedirect: boolean) {
    if (!form) return;
    setSlugAsk(false);
    setBusy(true);
    try {
      const publishAt = form.publishAt ? new Date(form.publishAt).toISOString() : form.status === "published" ? (original?.published_at ?? new Date().toISOString()) : null;
      const keepBody = !bodyDirty && original && original.content_html === null;
      const values = {
        title: form.title.trim(), slug: form.slug, excerpt: form.excerpt.trim(), category: form.category, author: form.author.trim() || blank.author,
        featured_image_url: form.image || null, featured_image_alt: form.imageAlt.trim() || null, faqs: form.faqs.filter((f) => f.q.trim() && f.a.trim()).map((f) => ({ q: f.q.trim(), a: f.a.trim() })) as unknown as Json,
        related_product_slugs: form.related, meta_title: form.metaTitle.trim() || null, meta_description: form.metaDescription.trim() || null, canonical_url: form.canonical.trim() || null,
        robots_index: !form.noindex, published_at: publishAt, status: form.status, ...(keepBody ? {} : { content_html: storeHtml(form.html) }),
      };
      let savedId = id;
      if (isNew) savedId = must(await supabase.from("cms_blog_posts").insert(values).select("id").single(), "Saving the post").id;
      else must(await supabase.from("cms_blog_posts").update(values).eq("id", id), "Saving the post");
      if (withRedirect && original) {
        const added = await supabase.from("redirects").upsert({ from_path: `/blogs/${original.slug}`, to_path: `/blogs/${form.slug}`, status_code: 301, enabled: true, auto_created: true }, { onConflict: "from_path" });
        if (added.error) toast.error("The post was saved, but the redirect could not be added. An administrator can add it under Redirects.");
      }
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(form.status === "published" ? "Post saved as published" : "Draft saved");
      if (isNew) await navigate({ to: "/admin/blogs/$id", params: { id: savedId }, replace: true });
    } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
  }
  function submit() {
    const problem = check();
    if (problem) return void toast.error(problem);
    if (slugChanged) return void setSlugAsk(true);
    void save(false);
  }
  async function remove() {
    if (!original || !window.confirm(`Move "${original.title}" to trash?`)) return;
    try {
      must(await supabase.from("cms_blog_posts").update({ deleted_at: new Date().toISOString(), status: "draft" }).eq("id", id), "Deleting the post");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Post moved to trash");
      await navigate({ to: "/admin/blogs" });
    } catch (error) { toast.error(errorText(error)); }
  }
  const scheduled = form.status === "published" && form.publishAt && new Date(form.publishAt).getTime() > Date.now();
  const card = "border border-border bg-card p-5";
  return (
    <AdminPage title={isNew ? "New blog post" : "Edit blog post"} intro={liveNote} actions={<>
      <Button asChild variant="outline" className="rounded-sm"><Link to="/admin/blogs">All posts</Link></Button>
      <Button type="button" variant="outline" className="rounded-sm" onClick={() => setPreview(true)}>Preview</Button>
      {original ? <Button type="button" variant="outline" className="rounded-sm text-destructive" onClick={remove}>Delete</Button> : null}
      <Button type="button" className="rounded-sm" disabled={busy} onClick={submit}>{busy ? "Saving…" : "Save post"}</Button>
    </>}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section className={`${card} space-y-4`}>
            <div><label htmlFor="b-title" className={adminLabel}>Title</label><input id="b-title" value={form.title} maxLength={160} onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} className={adminField} /></div>
            <div>
              <label htmlFor="b-slug" className={adminLabel}>Address: /blogs/…</label>
              <input id="b-slug" value={form.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }} className={adminField} />
              {slugChanged ? <p role="alert" className="mt-1.5 border-l-2 border-amber-500 bg-amber-50 p-2 text-xs text-amber-900">This post is already published at /blogs/{original?.slug}. Changing the address breaks old links unless a redirect is added; you will be asked when you save.</p> : null}
            </div>
            <div><label htmlFor="b-excerpt" className={adminLabel}>Excerpt (shown on the blog list)</label><textarea id="b-excerpt" rows={3} value={form.excerpt} maxLength={320} onChange={(e) => set({ excerpt: e.target.value })} className={adminField} /></div>
          </section>
          <section className={card}><h2 className="mb-3 font-display text-lg font-semibold">Article</h2><RichEditor html={form.html} onChange={(html) => { setBodyDirty(true); setForm((current) => (current ? { ...current, html } : current)); }} /></section>
          <section className={card}>
            <h2 className="font-display text-lg font-semibold">FAQs</h2>
            <p className="mt-1 text-sm text-muted-foreground">Shown at the end of the article and passed to Google as FAQ data.</p>
            <div className="mt-4 space-y-3">
              {form.faqs.map((faq, i) => (
                <div key={i} className="flex items-start gap-2 border border-border p-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <input aria-label={`Question ${i + 1}`} placeholder="Question" value={faq.q} onChange={(e) => set({ faqs: form.faqs.map((f, j) => (j === i ? { ...f, q: e.target.value } : f)) })} className={adminField} />
                    <textarea aria-label={`Answer ${i + 1}`} placeholder="Answer" rows={2} value={faq.a} onChange={(e) => set({ faqs: form.faqs.map((f, j) => (j === i ? { ...f, a: e.target.value } : f)) })} className={adminField} />
                  </div>
                  <button type="button" aria-label={`Remove question ${i + 1}`} className="p-1.5 text-muted-foreground hover:text-destructive" onClick={() => set({ faqs: form.faqs.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <button type="button" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline" onClick={() => set({ faqs: [...form.faqs, { q: "", a: "" }] })}><Plus className="h-4 w-4" />Add question</button>
          </section>
          <section className={card}>
            <h2 className="mb-4 font-display text-lg font-semibold">Search details</h2>
            <SeoFields idPrefix="b-seo" path={`/blogs/${form.slug || "…"}`} value={{ title: form.metaTitle, description: form.metaDescription, canonical: form.canonical }} placeholders={{ title: form.title, description: form.excerpt }} onChange={(next) => set({ metaTitle: next.title, metaDescription: next.description, canonical: next.canonical })} />
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.noindex} onChange={(e) => set({ noindex: e.target.checked })} />Hide this post from Google (noindex)</label>
          </section>
        </div>
        <aside className="space-y-6">
          <section className={`${card} space-y-4`}>
            <h2 className="font-display text-lg font-semibold">Publishing</h2>
            <div><label htmlFor="b-status" className={adminLabel}>Status</label><select id="b-status" value={form.status} onChange={(e) => set({ status: e.target.value === "published" ? "published" : "draft" })} className={adminField}><option value="draft">Draft</option><option value="published">Published</option></select></div>
            <div><label htmlFor="b-date" className={adminLabel}>Publish date</label><input id="b-date" type="datetime-local" value={form.publishAt} onChange={(e) => set({ publishAt: e.target.value })} className={adminField} /></div>
            {scheduled ? <p className="text-xs text-amber-800">Scheduled: this post appears with the first website publish after this date.</p> : null}
            {!admin.isStaff ? null : <p className="text-xs text-muted-foreground">Published posts appear on the website after the next “Publish website”.</p>}
          </section>
          <section className={`${card} space-y-4`}>
            <h2 className="font-display text-lg font-semibold">Details</h2>
            <div><label htmlFor="b-category" className={adminLabel}>Category</label><select id="b-category" value={form.category} onChange={(e) => set({ category: e.target.value })} className={adminField}><option value="">No category</option>{form.category && !categories.data?.some((c) => c.name === form.category) ? <option value={form.category}>{form.category}</option> : null}{categories.data?.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
            <div><label htmlFor="b-author" className={adminLabel}>Author</label><input id="b-author" value={form.author} maxLength={120} onChange={(e) => set({ author: e.target.value })} className={adminField} /></div>
          </section>
          <section className={`${card} space-y-3`}>
            <h2 className="font-display text-lg font-semibold">Featured image</h2>
            {form.image ? <img src={imagePreview ?? form.image} alt={form.imageAlt} className="aspect-[3/2] w-full bg-muted object-cover" /> : <p className="text-sm text-muted-foreground">No image chosen.</p>}
            <div className="flex flex-wrap gap-2"><MediaPicker onPick={(media) => { setImagePreview(media.preview); set({ image: media.url, imageAlt: form.imageAlt || media.alt }); }} />{form.image ? <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => { setImagePreview(null); set({ image: "", imageAlt: "" }); }}>Remove</Button> : null}</div>
            <div><label htmlFor="b-alt" className={adminLabel}>Image alt text</label><input id="b-alt" value={form.imageAlt} maxLength={200} onChange={(e) => set({ imageAlt: e.target.value })} className={adminField} /></div>
          </section>
          <section className={card}>
            <h2 className="font-display text-lg font-semibold">Related products</h2>
            <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto text-sm">
              {products.map((p) => <li key={p.slug}><label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={form.related.includes(p.slug)} onChange={(e) => set({ related: e.target.checked ? [...form.related, p.slug] : form.related.filter((s) => s !== p.slug) })} />{p.shortName}</label></li>)}
            </ul>
          </section>
        </aside>
      </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto rounded-sm">
          <DialogHeader><DialogTitle>{form.title || "Untitled post"}</DialogTitle><DialogDescription>Preview of the article as written now (not yet on the website).</DialogDescription></DialogHeader>
          {form.image ? <img src={imagePreview ?? form.image} alt={form.imageAlt} className="aspect-[3/2] w-full object-cover" /> : null}
          <div className="cms-html" dangerouslySetInnerHTML={{ __html: form.html }} />
          {form.faqs.filter((f) => f.q.trim()).length ? <div><h2 className="mb-2 text-xl font-bold">Frequently asked questions</h2>{form.faqs.filter((f) => f.q.trim()).map((f, i) => <div key={i} className="border-t border-border py-2"><h3 className="font-semibold">{f.q}</h3><p className="text-sm text-muted-foreground">{f.a}</p></div>)}</div> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={slugAsk} onOpenChange={setSlugAsk}>
        <DialogContent className="rounded-sm">
          <DialogHeader><DialogTitle>The address of a published post changed</DialogTitle><DialogDescription>Old links to /blogs/{original?.slug} will stop working. {admin.isAdmin ? "Add a permanent (301) redirect to the new address?" : "Ask an administrator to add a redirect under Redirects."}</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-sm" onClick={() => setSlugAsk(false)}>Cancel</Button>
            <Button type="button" variant="outline" className="rounded-sm" onClick={() => save(false)}>Save without redirect</Button>
            {admin.isAdmin ? <Button type="button" className="rounded-sm" onClick={() => save(true)}>Save and add redirect</Button> : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
