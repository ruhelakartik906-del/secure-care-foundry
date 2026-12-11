import { supabase } from "@/integrations/supabase/client";

// The admin server routes run on the Lovable-hosted copy of this project; the static live site calls them there.
const API_ORIGIN = "https://secure-care-foundry.lovable.app";

/** Calls an admin server route as the signed-in staff member. */
export async function adminApi<T = Record<string, unknown>>(name: "admin-users" | "publish-site", body: Record<string, unknown>): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");
  const host = window.location.hostname;
  const sameOrigin = host === "localhost" || host === "127.0.0.1" || host.endsWith(".lovable.app") || host.endsWith(".lovableproject.com");
  let response: Response;
  try {
    response = await fetch(`${sameOrigin ? "" : API_ORIGIN}/api/public/${name}`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  } catch {
    throw new Error("The server could not be reached. Please try again.");
  }
  const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !payload) throw new Error(payload?.error || "This could not be done. Please try again.");
  return payload;
}
