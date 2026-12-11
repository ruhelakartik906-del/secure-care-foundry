import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AdminError } from "@/components/admin/AuthCard";
import { AdminPage, AdminsOnly, td, th } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { adminApi } from "@/lib/admin/api";
import { formatWhen, must } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/activity")({ component: Activity, errorComponent: () => <AdminError /> });

const AREAS: Record<string, string> = { cms_blog_posts: "Blog post", cms_pages: "Page", cms_products: "Product page", cms_locations: "Location page", cms_site_settings: "Site settings", cms_testimonials: "Testimonial", redirects: "Redirect", blog_categories: "Category", media_assets: "Image", user_roles: "User role", enquiries: "Enquiry", website: "Website", users: "User" };
const ACTIONS: Record<string, string> = { insert: "Added", update: "Saved", delete: "Deleted", deleted: "Moved to trash", status_changed: "Status changed", publish_requested: "Publish started", invited: "Invited", role_changed: "Role changed", deactivated: "Deactivated", activated: "Activated" };
const query = { queryKey: ["admin", "activity"], queryFn: async () => must(await supabase.from("admin_activity").select("*").order("created_at", { ascending: false }).limit(300), "Loading the activity log") };

function Activity() {
  const { admin } = Route.useRouteContext();
  const log = useQuery({ ...query, enabled: admin.isAdmin });
  const people = useQuery({
    queryKey: ["admin", "users", "names"], enabled: admin.isAdmin, staleTime: 300_000, retry: false,
    queryFn: async () => Object.fromEntries((await adminApi<{ users: { id: string; email: string }[] }>("admin-users", { action: "list" })).users.map((u) => [u.id, u.email])),
  });
  if (!admin.isAdmin) return <AdminPage title="Activity log"><AdminsOnly /></AdminPage>;
  return (
    <AdminPage title="Activity log" intro="The latest 300 saves made in this dashboard.">
      {log.isError ? <AdminError /> : null}
      {log.data?.length === 0 ? <p className="text-sm text-muted-foreground">Nothing recorded yet.</p> : null}
      {log.data?.length ? (
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/50"><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>What</th><th className={th}>Item</th></tr></thead>
            <tbody className="divide-y divide-border">
              {log.data.map((row) => (
                <tr key={row.id}>
                  <td className={`${td} whitespace-nowrap`}>{formatWhen(row.created_at)}</td>
                  <td className={`${td} break-all`}>{row.user_id ? (people.data?.[row.user_id] ?? "Staff member") : "System"}</td>
                  <td className={td}>{ACTIONS[row.action] ?? row.action} · {AREAS[row.entity] ?? row.entity}</td>
                  <td className={`${td} break-all`}>{row.label ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AdminPage>
  );
}
