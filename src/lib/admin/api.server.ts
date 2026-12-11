// Shared checks for the admin server routes (/api/public/admin-users, /api/public/publish-site).
// The admin screens may run on a static host, so they call these routes cross-origin with the staff member's sign-in token.
export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
export const preflight = () => new Response(null, { status: 204, headers: cors });

/** Verifies the caller's sign-in token and reads their roles; returns a ready error response otherwise. */
export async function verifyCaller(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { error: json({ error: "Please sign in again." }, 401) } as const;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return { error: json({ error: "Please sign in again." }, 401) } as const;
  const { data: rows } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.user.id);
  const roles = (rows ?? []).map((row) => String(row.role));
  return { service: supabaseAdmin, userId: data.user.id, roles, isAdmin: roles.includes("admin"), isStaff: roles.some((role) => role === "admin" || role === "content_manager") } as const;
}
