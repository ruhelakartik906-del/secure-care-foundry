import { createFileRoute } from "@tanstack/react-router";
import { isPublishedMedia, isSafeMediaPath } from "@/lib/cms/media-access";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif" };
const missing = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

// Hands the website build the images used by published content. The image library itself stays private:
// a file is served only when published content refers to it, so drafts and unused uploads are never exposed.
export const Route = createFileRoute("/api/public/cms-media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = String(params._splat ?? "");
        if (!isSafeMediaPath(path)) return missing();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const snapshot = await supabaseAdmin.rpc("cms_public_snapshot");
        if (snapshot.error || !isPublishedMedia(snapshot.data, path)) return missing();
        const file = await supabaseAdmin.storage.from("media").download(path);
        if (file.error || !file.data) return missing();
        const type = TYPES[path.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
        return new Response(await file.data.arrayBuffer(), { headers: { "content-type": type, "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
      },
    },
  },
});
