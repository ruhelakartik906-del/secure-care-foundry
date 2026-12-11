import { adminField, adminLabel } from "@/components/admin/AuthCard";
import { SITE_URL } from "@/lib/site-url";

function Counter({ value, min, max }: { value: string; min: number; max: number }) {
  const n = value.trim().length;
  const ok = n >= min && n <= max;
  return <span className={`text-xs ${n === 0 ? "text-muted-foreground" : ok ? "text-emerald-700" : "text-amber-700"}`}>{n} characters (aim for {min}–{max})</span>;
}

/** How the page may look in Google results. */
export function SnippetPreview({ title, description, path }: { title: string; description: string; path: string }) {
  return (
    <div data-testid="snippet-preview" className="border border-border bg-background p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Google preview</p>
      <p className="mt-2 truncate text-xs text-emerald-800">{SITE_URL}{path}</p>
      <p className="truncate text-lg leading-snug text-[#1a0dab]">{title || "Page title"}</p>
      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{description || "The meta description appears here."}</p>
    </div>
  );
}

export type SeoValue = { title: string; description: string; canonical: string };

export function SeoFields({ value, onChange, path, idPrefix, disabled = false, placeholders = {} }: { value: SeoValue; onChange: (next: SeoValue) => void; path: string; idPrefix: string; disabled?: boolean; placeholders?: Partial<SeoValue> }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-end justify-between gap-3"><label htmlFor={`${idPrefix}-title`} className={adminLabel}>Meta title</label><Counter value={value.title} min={30} max={60} /></div>
        <input id={`${idPrefix}-title`} value={value.title} disabled={disabled} placeholder={placeholders.title} onChange={(e) => onChange({ ...value, title: e.target.value })} className={adminField} />
      </div>
      <div>
        <div className="flex items-end justify-between gap-3"><label htmlFor={`${idPrefix}-description`} className={adminLabel}>Meta description</label><Counter value={value.description} min={140} max={155} /></div>
        <textarea id={`${idPrefix}-description`} rows={3} value={value.description} disabled={disabled} placeholder={placeholders.description} onChange={(e) => onChange({ ...value, description: e.target.value })} className={adminField} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-canonical`} className={adminLabel}>Canonical address (leave empty to use the page's own address)</label>
        <input id={`${idPrefix}-canonical`} value={value.canonical} disabled={disabled} placeholder={placeholders.canonical ?? `${SITE_URL}${path}`} onChange={(e) => onChange({ ...value, canonical: e.target.value })} className={adminField} />
      </div>
      <SnippetPreview title={value.title || placeholders.title || ""} description={value.description || placeholders.description || ""} path={path} />
    </div>
  );
}
