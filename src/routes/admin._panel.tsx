import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { FileText, Files, Image, Inbox, LayoutDashboard, LogOut, MapPin, MessageSquareQuote, Package, Settings, Shuffle, Users, type LucideIcon } from "lucide-react";
import { AuthCard } from "@/components/admin/AuthCard";
import { Button } from "@/components/ui/button";
import { signOutAdmin } from "@/lib/admin/auth";
import { enquiriesQuery } from "@/lib/admin/enquiries";

// Guard for every admin page: signed out -> sign-in page; signed in without a staff role -> access denied.
export const Route = createFileRoute("/admin/_panel")({
  beforeLoad: async () => {
    // Loaded on demand so public pages never download the backend client.
    const { loadAdminSession } = await import("@/lib/admin/auth");
    const session = await loadAdminSession();
    if (!session) throw redirect({ to: "/admin/login" });
    return { admin: session };
  },
  component: AdminPanel,
});

const comingSoon: { section: string; label: string; icon: LucideIcon }[] = [
  { section: "blogs", label: "Blogs", icon: FileText },
  { section: "pages", label: "Pages", icon: Files },
  { section: "products", label: "Products", icon: Package },
  { section: "locations", label: "Locations", icon: MapPin },
  { section: "media", label: "Media", icon: Image },
  { section: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { section: "settings", label: "Settings", icon: Settings },
  { section: "redirects", label: "Redirects", icon: Shuffle },
  { section: "users", label: "Users", icon: Users },
];

const item = "flex min-h-10 shrink-0 items-center gap-2.5 px-3 py-2 text-sm text-navy-foreground/80 hover:bg-white/10 hover:text-navy-foreground";
const activeItem = { className: `${item} bg-white/15 font-semibold text-navy-foreground` };

function AdminPanel() {
  const { admin } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const enquiries = useQuery({ ...enquiriesQuery, enabled: admin.isAdmin });
  const newCount = enquiries.data?.filter((row) => row.status === "new").length ?? 0;

  async function handleSignOut() {
    await signOutAdmin(queryClient);
    await navigate({ to: "/admin/login", replace: true });
  }

  if (!admin.isStaff) {
    return (
      <AuthCard title="Access denied" intro={`${admin.email} is signed in but has no staff access to this dashboard. Ask an administrator to grant access.`}>
        <Button type="button" variant="outline" className="rounded-sm" onClick={handleSignOut}>Sign out</Button>
      </AuthCard>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="bg-navy text-navy-foreground md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto">
        <div className="px-4 py-4">
          <p className="font-display text-base font-bold">Unicare Admin</p>
          <p className="mt-0.5 truncate text-xs text-navy-foreground/70">{admin.email}</p>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:overflow-visible">
          <Link to="/admin" activeOptions={{ exact: true }} className={item} activeProps={activeItem}><LayoutDashboard className="h-4 w-4" />Dashboard</Link>
          <Link to="/admin/enquiries" className={item} activeProps={activeItem}>
            <Inbox className="h-4 w-4" />Enquiries
            {newCount > 0 ? <span data-testid="new-enquiries-badge" aria-label={`${newCount} new enquiries`} className="ml-auto bg-accent px-1.5 py-0.5 text-xs font-semibold text-accent-foreground">{newCount}</span> : null}
          </Link>
          {comingSoon.map(({ section, label, icon: Icon }) => (
            <Link key={section} to="/admin/$section" params={{ section }} className={item} activeProps={activeItem}><Icon className="h-4 w-4" />{label}</Link>
          ))}
          <button type="button" onClick={handleSignOut} className={`${item} text-left md:mt-4`}><LogOut className="h-4 w-4" />Sign out</button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
