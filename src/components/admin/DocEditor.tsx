import { Plus, Trash2 } from "lucide-react";
import { adminField } from "@/components/admin/AuthCard";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { cloneJson, type Path } from "@/lib/cms/paths";

// Generic section-by-section editor for a content document (text, lists, tables, FAQs, images).
const LABELS: Record<string, string> = { q: "Question", a: "Answer", h: "Heading", p: "Paragraphs", text: "Text", items: "List items", head: "Table header", rows: "Table rows", to: "Link address", faqs: "FAQs", intro: "Introduction", short: "Short summary", specs: "Specifications", alt: "Image alt text", src: "Image" };
const FIXED = new Set(["slug", "path", "kind", "type", "category", "w", "h_px", "related", "products", "state", "keyword"]);
const label = (key: string | number) => (typeof key === "number" ? `Item ${key + 1}` : (LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase())));
const isImage = (key: string | number, value: string) => /^\/(images|cms-media)\//.test(value) || (typeof key === "string" && /^(image|img|src|photo|heroImage|otImage|mgpsImage)$/i.test(key));

function blankLike(sample: unknown): unknown {
  if (typeof sample === "string") return "";
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (Array.isArray(sample)) return sample.length && typeof sample[0] !== "object" ? sample.map(blankLike) : [];
  if (sample && typeof sample === "object") return Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, FIXED.has(k) ? v : blankLike(v)]));
  return "";
}

type Props = { value: unknown; onChange: (next: unknown) => void; readOnly?: boolean; idPrefix: string };

export function DocEditor({ value, onChange, readOnly = false, idPrefix }: Props) {
  const set = (path: Path, next: unknown) => {
    const copy = cloneJson(value) as Record<string | number, unknown>;
    let cur = copy;
    for (const seg of path.slice(0, -1)) cur = cur[seg] as Record<string | number, unknown>;
    const last = path[path.length - 1];
    if (last === undefined) return onChange(next);
    cur[last] = next;
    onChange(copy);
  };
  return <Node value={value} path={[]} name="" set={set} readOnly={readOnly} idPrefix={idPrefix} />;
}

function Node({ value, path, name, set, readOnly, idPrefix }: { value: unknown; path: Path; name: string | number; set: (path: Path, next: unknown) => void; readOnly: boolean; idPrefix: string }) {
  const id = `${idPrefix}-${path.join("-") || "root"}`;
  const fixed = readOnly || (typeof name === "string" && FIXED.has(name));
  if (typeof value === "string") {
    const long = value.length > 70 || value.includes("\n");
    return (
      <div>
        {name !== "" ? <label htmlFor={id} className="mb-1 block text-xs font-medium text-foreground">{label(name)}</label> : null}
        {long ? <textarea id={id} aria-label={name === "" ? "Text" : undefined} value={value} disabled={fixed} rows={Math.min(10, Math.max(2, Math.ceil(value.length / 95)))} onChange={(e) => set(path, e.target.value)} className={adminField} />
          : <input id={id} aria-label={name === "" ? "Text" : undefined} value={value} disabled={fixed} onChange={(e) => set(path, e.target.value)} className={adminField} />}
        {isImage(name, value) && !fixed ? <div className="mt-1.5"><MediaPicker label="Pick from media library" onPick={(media) => set(path, media.url)} /></div> : null}
      </div>
    );
  }
  if (typeof value === "number") return <div><label htmlFor={id} className="mb-1 block text-xs font-medium">{label(name)}</label><input id={id} type="number" value={value} disabled={fixed} onChange={(e) => set(path, Number(e.target.value))} className={adminField} /></div>;
  if (typeof value === "boolean") return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value} disabled={fixed} onChange={(e) => set(path, e.target.checked)} />{label(name)}</label>;
  if (Array.isArray(value)) {
    const row = value.every((item) => typeof item === "string") && typeof name === "number" && value.length <= 6;
    return (
      <fieldset className={name === "" ? "" : "border border-border p-3"}>
        {name !== "" ? <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label(name)}</legend> : null}
        <div className={row ? "grid gap-2 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3"}>
          {value.map((item, i) => (
            <div key={i} className={row ? "" : "flex items-start gap-2"}>
              <div className="min-w-0 flex-1"><Node value={item} path={[...path, i]} name={i} set={set} readOnly={readOnly} idPrefix={idPrefix} /></div>
              {!row && !fixed ? <button type="button" aria-label={`Remove ${label(i).toLowerCase()}`} className="mt-5 shrink-0 p-1.5 text-muted-foreground hover:text-destructive" onClick={() => set(path, value.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button> : null}
            </div>
          ))}
        </div>
        {!row && !fixed ? <button type="button" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline" onClick={() => set(path, [...value, blankLike(value[value.length - 1] ?? "")])}><Plus className="h-4 w-4" />Add {typeof name === "string" && name ? label(name).toLowerCase().replace(/s$/, "") : "item"}</button> : null}
      </fieldset>
    );
  }
  if (value && typeof value === "object") {
    return (
      <fieldset className={name === "" ? "space-y-4" : "space-y-3 border border-border bg-background p-3"}>
        {name !== "" ? <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label(name)}</legend> : null}
        {Object.entries(value).map(([key, child]) => <Node key={key} value={child} path={[...path, key]} name={key} set={set} readOnly={readOnly} idPrefix={idPrefix} />)}
      </fieldset>
    );
  }
  return null;
}
