import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { json, preflight, verifyCaller } from "@/lib/admin/api.server";

const Role = z.enum(["admin", "content_manager"]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("invite"), email: z.string().trim().toLowerCase().email().max(200), role: Role, redirectTo: z.string().regex(/^https?:\/\/[^\s/]+\/admin\/reset-password$/).optional() }),
  z.object({ action: z.literal("set_role"), user_id: z.string().uuid(), role: Role }),
  z.object({ action: z.enum(["deactivate", "activate"]), user_id: z.string().uuid() }),
]);
const STAFF = ["admin", "content_manager"] as const;

// Staff accounts: list, invite by email, change role, deactivate. Signed-in administrators only.
export const Route = createFileRoute("/api/public/admin-users")({
  server: {
    handlers: {
      OPTIONS: async () => preflight(),
      POST: async ({ request }) => {
        const who = await verifyCaller(request);
        if ("error" in who) return who.error;
        if (!who.isAdmin) return json({ error: "Administrators only." }, 403);
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json({ error: "Please check the details and try again." }, 400);
        const body = parsed.data;
        const { service, userId } = who;
        const log = (action: string, label: string) => service.from("admin_activity").insert({ user_id: userId, action, entity: "users", label });
        const roleName = (role: string) => (role === "admin" ? "admin" : "staff");

        if (body.action === "list") {
          const { data, error } = await service.auth.admin.listUsers({ page: 1, perPage: 500 });
          if (error) return json({ error: "Users could not be loaded." }, 500);
          const { data: roles } = await service.from("user_roles").select("user_id, role");
          const users = data.users.map((user) => {
            const mine = (roles ?? []).filter((row) => row.user_id === user.id).map((row) => String(row.role));
            const banned = (user as { banned_until?: string | null }).banned_until;
            return { id: user.id, email: user.email ?? "", role: mine.includes("admin") ? "admin" : mine.includes("content_manager") ? "content_manager" : null, active: !(banned && new Date(banned).getTime() > Date.now()), confirmed: Boolean(user.email_confirmed_at), last_sign_in_at: user.last_sign_in_at ?? null };
          }).filter((user) => user.role !== null || !user.active);
          return json({ users });
        }

        if (body.action === "invite") {
          const saved = await service.from("staff_invites").upsert({ email: body.email, role: body.role, invited_by: userId });
          if (saved.error) return json({ error: "The invitation could not be saved." }, 500);
          const invited = await service.auth.admin.inviteUserByEmail(body.email, body.redirectTo ? { redirectTo: body.redirectTo } : {});
          let invitedId = invited.data.user?.id;
          if (invited.error || !invitedId) {
            // The person may already have an account: then only give access.
            const { data } = await service.auth.admin.listUsers({ page: 1, perPage: 500 });
            invitedId = data?.users.find((user) => (user.email ?? "").toLowerCase() === body.email)?.id;
            if (!invitedId) {
              await service.from("staff_invites").delete().eq("email", body.email);
              return json({ error: "The invitation email could not be sent. Please try again later." }, 502);
            }
          }
          await service.from("user_roles").delete().eq("user_id", invitedId).in("role", STAFF);
          const role = await service.from("user_roles").insert({ user_id: invitedId, role: body.role });
          if (role.error) return json({ error: "The role could not be saved." }, 500);
          await log("invited", `${body.email} as ${roleName(body.role)}`);
          return json({ ok: true });
        }

        if (body.user_id === userId) return json({ error: "You cannot change your own account here." }, 400);
        const { data: found } = await service.auth.admin.getUserById(body.user_id);
        if (!found?.user) return json({ error: "Unknown user." }, 404);
        const email = found.user.email ?? body.user_id;

        if (body.action === "set_role") {
          await service.from("user_roles").delete().eq("user_id", body.user_id).in("role", STAFF);
          const role = await service.from("user_roles").insert({ user_id: body.user_id, role: body.role });
          if (role.error) return json({ error: "The role could not be saved." }, 500);
          await log("role_changed", `${email} to ${roleName(body.role)}`);
          return json({ ok: true });
        }
        const updated = await service.auth.admin.updateUserById(body.user_id, { ban_duration: body.action === "deactivate" ? "876000h" : "none" });
        if (updated.error) return json({ error: "The account could not be updated." }, 500);
        await log(body.action === "deactivate" ? "deactivated" : "activated", email);
        return json({ ok: true });
      },
    },
  },
});
