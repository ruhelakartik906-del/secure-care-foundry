import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { AdminPage, AdminsOnly, Pill, td, th } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { errorText, formatWhen } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/users")({ component: UsersPage, errorComponent: () => <AdminError /> });

type StaffUser = { id: string; email: string; role: "admin" | "content_manager" | null; active: boolean; confirmed: boolean; last_sign_in_at: string | null };
const query = { queryKey: ["admin", "users"], queryFn: async () => (await adminApi<{ users: StaffUser[] }>("admin-users", { action: "list" })).users };
const roleName = (role: StaffUser["role"]) => (role === "admin" ? "Admin" : role === "content_manager" ? "Staff" : "No access");

function UsersPage() {
  const { admin } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const users = useQuery({ ...query, enabled: admin.isAdmin });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("content_manager");
  const [busy, setBusy] = useState(false);
  if (!admin.isAdmin) return <AdminPage title="Users"><AdminsOnly /></AdminPage>;
  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    try { await adminApi("admin-users", body); await queryClient.invalidateQueries({ queryKey: query.queryKey }); toast.success(done); return true; }
    catch (error) { toast.error(errorText(error)); return false; }
    finally { setBusy(false); }
  }
  return (
    <AdminPage title="Users" intro="Admins can do everything. Staff can edit content and work on enquiries, but cannot manage users, settings or redirects.">
      <form className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end" onSubmit={async (e) => { e.preventDefault(); if (await run({ action: "invite", email: email.trim().toLowerCase(), role, redirectTo: `${window.location.origin}/admin/reset-password` }, "Invitation sent")) setEmail(""); }}>
        <div><label htmlFor="u-email" className={adminLabel}>Email to invite</label><input id="u-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={adminField} /></div>
        <div><label htmlFor="u-role" className={adminLabel}>Role</label><select id="u-role" value={role} onChange={(e) => setRole(e.target.value)} className={adminField}><option value="content_manager">Staff</option><option value="admin">Admin</option></select></div>
        <Button type="submit" disabled={busy} className="rounded-sm">Send invitation</Button>
        <p className="text-xs text-muted-foreground sm:col-span-3">The person receives an email with a link to choose their own password.</p>
      </form>
      {users.isError ? <div className="mt-4"><AdminError message="Users could not be loaded. Please refresh the page." /></div> : null}
      {users.isLoading ? <p className="mt-6 text-sm text-muted-foreground">Loading…</p> : null}
      {users.data ? (
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/50"><tr><th className={th}>Email</th><th className={th}>Role</th><th className={th}>Status</th><th className={th}>Last sign-in</th><th className={th}>Actions</th></tr></thead>
            <tbody className="divide-y divide-border">
              {users.data.map((user) => {
                const self = user.id === admin.userId;
                return (
                  <tr key={user.id}>
                    <td className={`${td} break-all`}>{user.email}{self ? " (you)" : ""}</td>
                    <td className={td}>{self || !user.role ? roleName(user.role) : <select aria-label={`Role of ${user.email}`} value={user.role} disabled={busy} onChange={(e) => run({ action: "set_role", user_id: user.id, role: e.target.value }, "Role updated")} className="border border-input bg-background px-2 py-1 text-sm"><option value="content_manager">Staff</option><option value="admin">Admin</option></select>}</td>
                    <td className={td}>{!user.active ? <Pill tone="grey">Deactivated</Pill> : user.confirmed ? <Pill tone="green">Active</Pill> : <Pill tone="amber">Invited</Pill>}</td>
                    <td className={td}>{formatWhen(user.last_sign_in_at)}</td>
                    <td className={td}>{self ? null : <Button type="button" size="sm" variant="outline" disabled={busy} className="rounded-sm" onClick={() => { if (user.active && !window.confirm(`Deactivate ${user.email}? They will no longer be able to sign in.`)) return; void run({ action: user.active ? "deactivate" : "activate", user_id: user.id }, user.active ? "User deactivated" : "User activated"); }}>{user.active ? "Deactivate" : "Activate"}</Button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
