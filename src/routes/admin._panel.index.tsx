import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AdminError } from "@/components/admin/AuthCard";
import { countByProduct, enquiriesQuery, enquiryCounts, formatIst, statusLabel } from "@/lib/admin/enquiries";

export const Route = createFileRoute("/admin/_panel/")({
  loader: async ({ context }) => {
    // Loaded on demand so public pages never download the backend client.
    const { enquiriesQuery: query } = await import("@/lib/admin/enquiries");
    await context.queryClient.ensureQueryData(query);
  },
  component: Dashboard,
  errorComponent: () => <AdminError />,
  notFoundComponent: () => <AdminError message="This admin page does not exist." />,
});

function Dashboard() {
  const { data } = useSuspenseQuery(enquiriesQuery);
  const { admin } = Route.useRouteContext();
  const counts = enquiryCounts(data, new Date());
  const byProduct = countByProduct(data);
  const latest = data.slice(0, 5);
  const cards = [{ label: "Enquiries today", value: counts.today }, { label: "This week", value: counts.week }, { label: "This month", value: counts.month }];

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground">Dashboard</h1>
      {!admin.isAdmin ? <p className="mt-2 text-sm text-muted-foreground">Enquiries are visible to administrators only.</p> : null}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">{card.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="border border-border bg-card p-5">
          <h2 className="font-display text-lg font-semibold text-foreground">Enquiries by product</h2>
          {byProduct.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No enquiries yet.</p> : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {byProduct.map((row) => <li key={row.product} className="flex items-center justify-between gap-4 py-2"><span className="min-w-0 truncate">{row.product}</span><span className="font-semibold">{row.count}</span></li>)}
            </ul>
          )}
        </section>
        <section className="border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-foreground">Latest enquiries</h2>
            <Link to="/admin/enquiries" className="text-sm text-brand-blue underline-offset-2 hover:underline">View all</Link>
          </div>
          {latest.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No enquiries yet.</p> : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {latest.map((row) => (
                <li key={row.id} className="py-2">
                  <div className="flex items-center justify-between gap-4"><span className="min-w-0 truncate font-medium">{row.name}</span><span className="shrink-0 text-xs text-muted-foreground">{formatIst(row.created_at)}</span></div>
                  <p className="truncate text-muted-foreground">{row.product ?? "Not specified"} · {row.phone} · {statusLabel(row.status)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
