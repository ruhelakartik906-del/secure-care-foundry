import type { ReactNode } from "react";

export const adminField = "w-full border border-input bg-background px-3 py-2.5 text-sm outline-hidden focus:border-brand-blue focus:ring-1 focus:ring-ring";
export const adminLabel = "mb-1 block text-xs font-medium text-foreground";

export function AuthCard({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm border border-border bg-card p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Unicare Medical Solutions</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">{title}</h1>
        {intro ? <p className="mt-2 text-sm text-muted-foreground">{intro}</p> : null}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function AdminError({ message = "This section could not be loaded. Please refresh the page." }: { message?: string }) {
  return <div className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{message}</div>;
}
