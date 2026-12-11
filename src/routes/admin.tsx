import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet, createFileRoute, useRouter } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

// The whole admin section is client-rendered: it is never prerendered, indexed or listed in the sitemap.
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin | Unicare Medical Solutions" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminRoot,
});

function AdminRoot() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const currentUser = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED" && event !== "INITIAL_SESSION") return;
      const userId = session?.user.id ?? null;
      const changed = currentUser.current !== undefined && currentUser.current !== userId;
      currentUser.current = userId;
      // Tab focus re-announces the same sign-in; only a real change of account reloads the section.
      if (!changed) return;
      void router.invalidate();
      if (userId) void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <div className="min-h-screen bg-secondary/40 text-foreground">
      <Outlet />
      <Toaster />
    </div>
  );
}
