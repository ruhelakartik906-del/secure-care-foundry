import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const STAFF_ROLES = ["admin", "content_manager"] as const;

export type AdminSession = { userId: string; email: string; roles: string[]; isStaff: boolean; isAdmin: boolean };

/** Reads the signed-in user and their roles; the database enforces the same roles on every read and write. */
export async function loadAdminSession(): Promise<AdminSession | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: rows } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const roles = (rows ?? []).map((row) => String(row.role));
  return { userId: user.id, email: user.email ?? "", roles, isStaff: roles.some((role) => (STAFF_ROLES as readonly string[]).includes(role)), isAdmin: roles.includes("admin") };
}

export async function signOutAdmin(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.clear();
  await supabase.auth.signOut();
}
