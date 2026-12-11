import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminField, adminLabel } from "@/components/admin/AuthCard";
import { errorText, listMedia, uploadMedia, type MediaRow } from "@/lib/admin/cms";

export const mediaQuery = { queryKey: ["admin", "media"], queryFn: listMedia, staleTime: 60_000 };
export type PickedMedia = { url: string; alt: string; preview: string | null };

/** Upload form: converts to WebP (max 1600px wide) and requires alt text. */
export function MediaUpload({ onUploaded }: { onUploaded?: (row: MediaRow) => void }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const file = input.current?.files?.[0];
    if (!file) return void toast.error("Please choose an image file first.");
    if (!alt.trim()) return void toast.error("Please describe the image (alt text).");
    setBusy(true);
    try {
      const row = await uploadMedia(file, alt);
      await queryClient.invalidateQueries({ queryKey: mediaQuery.queryKey });
      setAlt("");
      if (input.current) input.current.value = "";
      toast.success("Image uploaded");
      onUploaded?.(row);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div><label htmlFor="media-file" className={adminLabel}>Image file</label><input id="media-file" ref={input} type="file" accept="image/*" className="w-full text-sm" /></div>
      <div><label htmlFor="media-alt" className={adminLabel}>Alt text (describe the image)</label><input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={adminField} /></div>
      <Button type="submit" disabled={busy} className="rounded-sm">{busy ? "Uploading…" : "Upload image"}</Button>
      <p className="text-xs text-muted-foreground sm:col-span-3">Images are converted to WebP and resized to at most 1600px wide.</p>
    </form>
  );
}

/** "Choose image" button that opens the library (with upload) and returns the picked image. */
export function MediaPicker({ onPick, label = "Choose image", disabled = false }: { onPick: (media: PickedMedia) => void; label?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const media = useQuery({ ...mediaQuery, enabled: open });
  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={disabled} className="rounded-sm" onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto rounded-sm">
          <DialogHeader><DialogTitle>Media library</DialogTitle><DialogDescription>Pick an image or upload a new one.</DialogDescription></DialogHeader>
          <MediaUpload />
          {media.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
          {media.data?.length === 0 ? <p className="text-sm text-muted-foreground">No images yet.</p> : null}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {media.data?.map((row) => (
              <li key={row.id}>
                <button type="button" aria-label={`Use image: ${row.alt}`} className="block w-full border border-border bg-muted text-left hover:border-brand-blue" onClick={() => { onPick({ url: row.url, alt: row.alt, preview: row.preview }); setOpen(false); }}>
                  {row.preview ? <img src={row.preview} alt={row.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" /> : <span className="flex aspect-[4/3] items-center justify-center text-xs text-muted-foreground">No preview</span>}
                  <span className="block truncate px-2 py-1 text-xs">{row.alt}</span>
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
