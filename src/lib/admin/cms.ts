import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { BlogSection } from "@/data/blogs";

export type Tables = Database["public"]["Tables"];
export type BlogRow = Tables["cms_blog_posts"]["Row"];
export type MediaRow = Tables["media_assets"]["Row"];
export type Faq = { q: string; a: string };

export const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
export const formatWhen = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—");

/** Throws a plain-language error for any failed database call. */
export function must<T>(result: { data: T; error: { message: string; code?: string } | null }, what: string): NonNullable<T> {
  return maybe(result, what) as NonNullable<T>;
}
/** Like must, for reads that may find nothing. */
export function maybe<T>(result: { data: T; error: { message: string; code?: string } | null }, what: string): T {
  if (result.error) {
    if (result.error.code === "23505") throw new Error(`${what}: this address or name is already in use.`);
    if (result.error.code === "42501") throw new Error(`${what}: your account is not allowed to do this.`);
    throw new Error(`${what} failed. Please try again.`);
  }
  return result.data;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

// ---------- Blog status ----------
export type BlogState = "draft" | "published" | "scheduled";
export const blogState = (row: Pick<BlogRow, "status" | "published_at">, now = Date.now()): BlogState =>
  row.status !== "published" ? "draft" : row.published_at && new Date(row.published_at).getTime() > now ? "scheduled" : "published";

// ---------- Built-in article sections -> editor HTML ----------
const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (text: string) => escapeHtml(text).replace(/\[([^\]]+)\]\((\/[^)]*)\)/g, (_m, label: string, href: string) => `<a href="${href}">${label}</a>`);
export function sectionsToHtml(sections: BlogSection[]): string {
  return sections.map((s) => [
    s.heading ? `<h2>${escapeHtml(s.heading)}</h2>` : "",
    ...s.paragraphs.map((p) => `<p>${inline(p)}</p>`),
    s.bullets?.length ? `<ul>${s.bullets.map((b) => `<li><p>${inline(b)}</p></li>`).join("")}</ul>` : "",
  ].join("")).join("");
}

// ---------- Media library ----------
// Files live in the private "media" bucket (staff only; no anonymous read). Content stores "/cms-media/<path>"; the website build copies those files onto the site's own domain.
export const MEDIA_PREFIX = "/cms-media/";
const SIGNED = /https?:\/\/[^"'\s)]+\/storage\/v1\/object\/sign\/media\/([A-Za-z0-9/_.-]+)\?token=[^"'\s)]+/g;

export async function signedMediaUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabase.storage.from("media").createSignedUrls(paths, 60 * 60 * 12);
  return Object.fromEntries((data ?? []).flatMap((row) => (row.path && row.signedUrl ? [[row.path, row.signedUrl]] : [])));
}
/** Editor HTML -> stored HTML (temporary preview links become permanent site paths). */
export const storeHtml = (html: string) => html.replace(SIGNED, (_m, path: string) => `${MEDIA_PREFIX}${path}`);
/** Stored HTML -> editor HTML (site paths become temporary preview links so images show while editing). */
export async function displayHtml(html: string): Promise<string> {
  const paths = [...new Set([...html.matchAll(/\/cms-media\/([A-Za-z0-9/_.-]+)/g)].map((m) => m[1] as string))];
  const urls = await signedMediaUrls(paths);
  return html.replace(/\/cms-media\/([A-Za-z0-9/_.-]+)/g, (m, path: string) => urls[path] ?? m);
}
export const mediaPathOf = (value: string) => (value.startsWith(MEDIA_PREFIX) ? value.slice(MEDIA_PREFIX.length) : null);

const MAX_WIDTH = 1600;
/** Converts any picked image to WebP, at most 1600px wide. */
export async function toWebp(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) throw new Error("This image could not be converted. Please try a JPG or PNG file.");
  return { blob, width, height };
}

export async function uploadMedia(file: File, alt: string): Promise<MediaRow> {
  if (!alt.trim()) throw new Error("Please describe the image (alt text) before uploading.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const { blob, width, height } = await toWebp(file);
  const now = new Date();
  const name = slugify(file.name.replace(/\.[^.]+$/, "")) || "image";
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${name}-${now.getTime().toString(36)}.webp`;
  const upload = await supabase.storage.from("media").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
  if (upload.error) throw new Error("The image could not be uploaded. Please try again.");
  const { data: user } = await supabase.auth.getUser();
  const inserted = await supabase.from("media_assets").insert({ path, url: `${MEDIA_PREFIX}${path}`, alt: alt.trim(), width, height, size_bytes: blob.size, created_by: user.user?.id ?? null }).select().single();
  if (inserted.error) {
    await supabase.storage.from("media").remove([path]);
    throw new Error("The image could not be saved to the library. Please try again.");
  }
  return inserted.data;
}

export async function deleteMedia(row: Pick<MediaRow, "id" | "path">): Promise<void> {
  must(await supabase.from("media_assets").delete().eq("id", row.id), "Deleting the image");
  await supabase.storage.from("media").remove([row.path]);
}

export async function listMedia(): Promise<(MediaRow & { preview: string | null })[]> {
  const rows = must(await supabase.from("media_assets").select("*").order("created_at", { ascending: false }).limit(500), "Loading the media library");
  const urls = await signedMediaUrls(rows.map((row) => row.path));
  return rows.map((row) => ({ ...row, preview: urls[row.path] ?? null }));
}

export const categoriesQuery = {
  queryKey: ["admin", "categories"],
  queryFn: async () => must(await supabase.from("blog_categories").select("id, name, slug, sort_order").order("sort_order").order("name"), "Loading categories"),
};
