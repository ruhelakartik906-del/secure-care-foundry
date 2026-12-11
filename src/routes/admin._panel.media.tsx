import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError } from "@/components/admin/AuthCard";
import { MediaUpload, mediaQuery } from "@/components/admin/MediaPicker";
import { AdminPage } from "@/components/admin/ui";
import { deleteMedia, errorText } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/media")({ component: MediaLibrary, errorComponent: () => <AdminError /> });

function MediaLibrary() {
  const queryClient = useQueryClient();
  const media = useQuery(mediaQuery);
  async function remove(row: { id: string; path: string; alt: string }) {
    if (!window.confirm(`Delete "${row.alt}"? Pages that still use this image will show a broken picture after the next publish.`)) return;
    try {
      await deleteMedia(row);
      await queryClient.invalidateQueries({ queryKey: mediaQuery.queryKey });
      toast.success("Image deleted");
    } catch (error) { toast.error(errorText(error)); }
  }
  async function copy(url: string) {
    await navigator.clipboard.writeText(url);
    toast.success("Image address copied");
  }
  return (
    <AdminPage title="Media" intro="Upload images once and reuse them in blog posts and page editors. Every image needs alt text.">
      <MediaUpload />
      {media.isError ? <div className="mt-4"><AdminError /></div> : null}
      {media.data?.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">No images yet.</p> : null}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {media.data?.map((row) => (
          <li key={row.id} className="border border-border bg-card">
            {row.preview ? <img src={row.preview} alt={row.alt} className="aspect-[4/3] w-full bg-muted object-cover" loading="lazy" /> : <div className="aspect-[4/3] bg-muted" />}
            <div className="p-3">
              <p className="line-clamp-2 text-sm font-medium">{row.alt}</p>
              <p className="mt-1 text-xs text-muted-foreground">{row.width}×{row.height} · {Math.round((row.size_bytes ?? 0) / 1024)} KB</p>
              <div className="mt-2 flex gap-2">
                <Button type="button" size="sm" variant="outline" className="rounded-sm" onClick={() => copy(row.url)}>Copy address</Button>
                <Button type="button" size="sm" variant="outline" className="rounded-sm text-destructive" onClick={() => remove(row)}>Delete</Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
