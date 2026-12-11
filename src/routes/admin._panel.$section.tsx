import { createFileRoute, notFound } from "@tanstack/react-router";

const sections: Record<string, string> = { blogs: "Blogs", pages: "Pages", products: "Products", locations: "Locations", media: "Media", testimonials: "Testimonials", settings: "Settings", redirects: "Redirects", users: "Users" };

export const Route = createFileRoute("/admin/_panel/$section")({
  loader: ({ params }) => {
    const title = sections[params.section];
    if (!title) throw notFound();
    return { title };
  },
  component: ComingSoon,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This admin page does not exist.</p>,
  errorComponent: () => <p className="text-sm text-destructive">This section could not be loaded.</p>,
});

function ComingSoon() {
  const { title } = Route.useLoaderData();
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>
      <div className="mt-6 border border-dashed border-border bg-card p-10 text-center">
        <p className="font-display text-lg font-semibold text-foreground">Coming soon</p>
        <p className="mt-1 text-sm text-muted-foreground">This section will be added in a later step.</p>
      </div>
    </div>
  );
}
