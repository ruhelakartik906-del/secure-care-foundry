import type { ReactNode } from "react";

export function AdminPage({ title, intro, actions, children }: { title: string; intro?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>{intro ? <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{intro}</p> : null}</div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function AdminsOnly() {
  return <div className="border border-border bg-card p-6 text-sm text-muted-foreground">This section is for administrators only.</div>;
}

export const liveNote = "Changes are saved straight away and appear on the website after the next “Publish website”.";
export const th = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const td = "px-3 py-2 align-top text-sm";
export function Pill({ tone, children }: { tone: "green" | "amber" | "grey"; children: ReactNode }) {
  const tones = { green: "bg-emerald-100 text-emerald-800", amber: "bg-amber-100 text-amber-800", grey: "bg-muted text-muted-foreground" };
  return <span className={`inline-block px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
