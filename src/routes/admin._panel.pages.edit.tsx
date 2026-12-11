import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { DocEditor } from "@/components/admin/DocEditor";
import { SeoFields } from "@/components/admin/SeoFields";
import { AdminPage, liveNote } from "@/components/admin/ui";
import { errorText } from "@/lib/admin/cms";
import { fetchLiveSeo, loadPageOverrides, savePageOverrides, type LiveSeo, type OverrideMap } from "@/lib/admin/pages";
import { docsFor, pageInfo, seoBase, seoKey, viewOf } from "@/lib/admin/registry";
import { applyOverrides, cloneJson, diffDoc, type Override } from "@/lib/cms/paths";
import { SITE_URL } from "@/lib/site-url";
import { staticPaths } from "@/lib/static-pages";

export const Route = createFileRoute("/admin/_panel/pages/edit")({
  validateSearch: (search: Record<string, unknown>): { path?: string } => (typeof search["path"] === "string" && search["path"] ? { path: search["path"] } : {}),
  component: PageEditor,
  errorComponent: () => <AdminError />,
});

const SEO_FIELDS = ["title", "description", "h1", "canonical"] as const;
type SeoForm = Record<(typeof SEO_FIELDS)[number], string>;

function PageEditor() {
  const { path = "/" } = Route.useSearch();
  const known = useMemo(() => staticPaths().includes(path) && !/^\/blogs\/.+/.test(path), [path]);
  if (!known) return <AdminPage title="Page not found"><p className="text-sm text-muted-foreground">This page is not part of the website. <Link to="/admin/pages" search={{}} className="text-brand-blue underline">Back to all pages</Link></p></AdminPage>;
  return <Editor key={path} path={path} />;
}

function Editor({ path }: { path: string }) {
  const queryClient = useQueryClient();
  const info = useMemo(() => pageInfo(path), [path]);
  const docs = useMemo(() => docsFor(path), [path]);
  const saved = useQuery({ queryKey: ["admin", "page-overrides", path], queryFn: () => loadPageOverrides(info) });
  const live = useQuery({ queryKey: ["admin", "live-seo", path], queryFn: () => fetchLiveSeo(path), staleTime: 60_000 });
  const [values, setValues] = useState<Record<string, unknown> | null>(null);
  const [seo, setSeo] = useState<SeoForm>({ title: "", description: "", h1: "", canonical: "" });
  const [busy, setBusy] = useState(false);

  const savedSeo = (map: OverrideMap) => Object.fromEntries((map[seoKey(path)] ?? []).flatMap(([p, v]) => (typeof p[0] === "string" && typeof v === "string" ? [[p[0], v]] : []))) as Partial<SeoForm>;
  const baseline = (liveSeo: LiveSeo): SeoForm => {
    const code = seoBase(path);
    return { title: code.title ?? liveSeo.title, description: code.description ?? liveSeo.description, h1: code.h1 ?? liveSeo.h1, canonical: code.canonical ?? "" };
  };
  function load(map: OverrideMap, liveSeo: LiveSeo) {
    setValues(Object.fromEntries(docs.map((d) => {
      const full = cloneJson(d.value);
      applyOverrides(full, map[d.key] ?? []);
      return [d.key, viewOf(d, full)];
    })));
    setSeo({ ...baseline(liveSeo), ...savedSeo(map) });
  }
  useEffect(() => {
    if (saved.data && live.data && values === null) load(saved.data, live.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.data, live.data]);

  if (saved.isError) return <AdminPage title={info.title}><AdminError /></AdminPage>;
  if (!values || !saved.data || !live.data) return <AdminPage title={info.title}><p className="text-sm text-muted-foreground">Loading the current text…</p></AdminPage>;
  const liveSeo = live.data;
  const savedMap = saved.data;

  async function write(map: OverrideMap, done: string) {
    setBusy(true);
    try {
      await savePageOverrides(info, map, { docs: values, seo });
      queryClient.setQueryData(["admin", "page-overrides", path], map);
      await queryClient.invalidateQueries({ queryKey: ["admin", "edited-pages"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "pending-changes"] });
      toast.success(done);
      return true;
    } catch (error) { toast.error(errorText(error)); return false; } finally { setBusy(false); }
  }
  async function save() {
    const map: OverrideMap = {};
    for (const d of docs) {
      const changes = diffDoc(viewOf(d, d.value), values?.[d.key]);
      if (changes.length) map[d.key] = changes;
    }
    const base = baseline(liveSeo);
    const before = savedSeo(savedMap);
    const seoChanges: Override[] = [];
    for (const field of SEO_FIELDS) {
      const value = seo[field].trim();
      if (!value) continue;
      if (field === "canonical" && !/^(\/|https:\/\/)\S*$/.test(value)) return void toast.error("The canonical address must start with / or https://");
      if (field in before || value !== base[field]) seoChanges.push([[field], value]);
    }
    if (seoChanges.length) map[seoKey(path)] = seoChanges;
    await write(map, "Page saved");
  }
  async function reset() {
    if (!window.confirm("Remove every dashboard edit of this page and go back to the built-in text?")) return;
    if (await write({}, "Page reset to the built-in text")) load({}, liveSeo);
  }

  return (
    <AdminPage title={info.title} {...(info.locked ? {} : { intro: liveNote })} actions={<>
      <Button asChild variant="outline" className="rounded-sm"><a href={path} target="_blank" rel="noopener noreferrer">View page</a></Button>
      {info.locked ? null : <><Button type="button" variant="outline" className="rounded-sm" disabled={busy} onClick={reset}>Reset to built-in text</Button><Button type="button" className="rounded-sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save page"}</Button></>}
    </>}>
      <p className="break-all text-xs text-muted-foreground">{SITE_URL}{path}</p>
      {info.locked ? <div role="alert" className="mt-4 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"><strong>This page is locked.</strong> The Laminar Air Flow page uses wording supplied by the company and must not change, so it can only be viewed here.</div> : null}
      <section className="mt-6 max-w-4xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold">Search details</h2>
        <div className="mt-4 space-y-4">
          <div><label htmlFor="seo-h1" className={adminLabel}>Main heading (H1)</label><input id="seo-h1" value={seo.h1} disabled={info.locked} onChange={(e) => setSeo({ ...seo, h1: e.target.value })} className={adminField} /></div>
          <SeoFields idPrefix="seo" path={path} disabled={info.locked} value={{ title: seo.title, description: seo.description, canonical: seo.canonical }} onChange={(next) => setSeo({ ...seo, ...next })} />
        </div>
      </section>
      {docs.length === 0 ? <p className="mt-6 max-w-4xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">The body text of this page is part of its layout and is not editable here yet. Its heading and search details above can be changed.</p> : null}
      {docs.map((d) => (
        <section key={d.key} className="mt-6 max-w-4xl border border-border bg-card p-5">
          <h2 className="font-display text-lg font-semibold">{d.label}</h2>
          <div className="mt-4"><DocEditor idPrefix={d.key.replace(/[^a-z0-9]+/gi, "-")} value={values[d.key]} readOnly={info.locked} onChange={(next) => setValues({ ...values, [d.key]: next })} /></div>
        </section>
      ))}
      {info.locked ? null : <div className="mt-6"><Button type="button" className="rounded-sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save page"}</Button></div>}
    </AdminPage>
  );
}
