import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { json, preflight, verifyCaller } from "@/lib/admin/api.server";

const Body = z.object({ check: z.boolean().optional() });

// Starts a website build through the hosting's deploy link (secret DEPLOY_HOOK_URL). Signed-in staff only.
export const Route = createFileRoute("/api/public/publish-site")({
  server: {
    handlers: {
      OPTIONS: async () => preflight(),
      POST: async ({ request }) => {
        const who = await verifyCaller(request);
        if ("error" in who) return who.error;
        if (!who.isStaff) return json({ error: "Staff only." }, 403);
        const body = Body.safeParse(await request.json().catch(() => ({})));
        if (!body.success) return json({ error: "Invalid request." }, 400);
        const hook = process.env["DEPLOY_HOOK_URL"] ?? "";
        const configured = /^https:\/\/\S+$/.test(hook);
        if (body.data.check || !configured) return json({ configured });
        let ok = false;
        try {
          ok = (await fetch(hook, { method: "POST" })).ok;
        } catch {
          ok = false;
        }
        await who.service.from("admin_activity").insert({ user_id: who.userId, action: "publish_requested", entity: "website", label: ok ? "Build started" : "Build could not be started" });
        return json({ configured: true, ok });
      },
    },
  },
});
