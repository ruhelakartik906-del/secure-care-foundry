import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import build from "@/data/cms/build.json";
import { supabase } from "@/integrations/supabase/client";
import { formatWhen } from "@/lib/admin/cms";

/** Shows how many saved changes are waiting for the next website build, and starts one when a deploy hook is set. */
export function GoLiveCard() {
  const [busy, setBusy] = useState(false);
  const pending = useQuery({
    queryKey: ["admin", "pending-changes", build.builtAt],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("cms_pending_changes", { _since: build.builtAt });
      if (error) throw new Error("Could not count waiting changes.");
      return data ?? 0;
    },
  });
  const hook = useQuery({
    queryKey: ["admin", "deploy-hook"],
    staleTime: 300_000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("publish-site", { body: { check: true } });
      if (error) return { configured: false };
      return { configured: Boolean((data as { configured?: boolean } | null)?.configured) };
    },
  });
  async function publish() {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("publish-site", { body: {} });
    setBusy(false);
    const result = data as { ok?: boolean; configured?: boolean } | null;
    if (error || !result?.ok) return void toast.error("The website build could not be started. Please try again.");
    toast.success("Website build started. Changes go live in a few minutes.");
  }
  const count = pending.data ?? 0;
  return (
    <section aria-labelledby="go-live-heading" className="mt-6 border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="go-live-heading" className="font-display text-lg font-semibold text-foreground">Go live</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {pending.isError ? "Waiting changes could not be counted." : pending.isLoading ? "Counting waiting changes…" : count === 0 ? "No saved changes are waiting. The website is up to date." : <><strong data-testid="pending-count" className="text-foreground">{count}</strong> saved {count === 1 ? "change is" : "changes are"} waiting to go live.</>}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Website last built: {formatWhen(build.builtAt)}</p>
        </div>
        {hook.data?.configured ? <Button type="button" className="rounded-sm" disabled={busy} onClick={publish}>{busy ? "Starting…" : "Publish website"}</Button> : null}
      </div>
      {hook.data && !hook.data.configured ? <p className="mt-3 border-l-2 border-brand-blue bg-muted/50 p-3 text-sm text-foreground">The website is rebuilt only when it is published. To make saved changes live, the owner opens this project in Lovable and clicks <strong>Publish</strong> (or redeploys on the hosting). An automatic “Publish website” button appears here once a deploy link is set up.</p> : null}
    </section>
  );
}
