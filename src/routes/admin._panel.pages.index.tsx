import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AdminError, adminField } from "@/components/admin/AuthCard";
import { AdminPage, Pill, td, th } from "@/components/admin/ui";
import { editedPages } from "@/lib/admin/pages";
import { listPages, type PageType } from "@/lib/admin/registry";

const TYPES: Record<string, { title: string; intro: string }> = {
  product: { title: "Products", intro: "Every product page. Open one to edit its text, images, FAQs and search details." },
  location: { title: "Locations", intro: "Every state and city page. Open one to edit its text, FAQs and search details." },
  guide: { title: "Guides", intro: "Compliance and comparison guides." },
};
const typeName: Record<PageType, string> = { page: "Page", product: "Product", location: "Location", guide: "Guide" };

export const Route = createFileRoute("/admin/_panel/pages/")({
  validateSearch: (search: Record<string, unknown>): { type?: string; q?: string } => ({
    ...(typeof search["type"] === "string" && search["type"] ? { type: search["type"] } : {}),
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
  }),
  component: PagesList,
  errorComponent: () => <AdminError />,
});

function PagesList() {
  const { type, q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const pages = useMemo(() => listPages(), []);
  const edited = useQuery({ queryKey: ["admin", "edited-pages"], queryFn: editedPages });
  const needle = q.trim().toLowerCase();
  const rows = pages.filter((page) => (!type || page.type === type) && (!needle || page.title.toLowerCase().includes(needle) || page.path.toLowerCase().includes(needle)));
  const head = (type && TYPES[type]) || { title: "Pages", intro: "Every public page of the website. Open one to edit its text sections, headings, images and search details. Blog posts are edited under Blogs." };
  return (
    <AdminPage title={head.title} intro={head.intro}>
      <div className="max-w-md"><label htmlFor="page-search" className="sr-only">Search pages</label><input id="page-search" type="search" placeholder="Search by name or address" value={q} onChange={(e) => navigate({ to: ".", search: (prev) => { const { q: _q, ...rest } = prev; return e.target.value ? { ...rest, q: e.target.value } : rest; }, replace: true })} className={adminField} /></div>
      <p className="mt-3 text-sm text-muted-foreground">{rows.length} {rows.length === 1 ? "page" : "pages"}</p>
      <div className="mt-3 overflow-x-auto border border-border bg-card">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50"><tr><th className={th}>Page</th><th className={th}>Kind</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((page) => (
              <tr key={page.path}>
                <td className={td}><p className="font-medium">{page.title}</p><p className="break-all text-xs text-muted-foreground">{page.path}</p></td>
                <td className={td}>{typeName[page.type]}</td>
                <td className={td}>{page.locked ? <Pill tone="amber">Locked</Pill> : edited.data?.has(page.path) ? <Pill tone="green">Edited here</Pill> : <Pill tone="grey">Built-in text</Pill>}</td>
                <td className={td}><Link to="/admin/pages/edit" search={{ path: page.path }} className="font-medium text-brand-blue underline-offset-2 hover:underline">{page.locked ? "View" : "Edit"}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  );
}
