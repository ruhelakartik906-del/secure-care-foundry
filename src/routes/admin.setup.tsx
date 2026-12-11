import { useState } from "react";
import { Link, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { AuthCard, adminField, adminLabel } from "@/components/admin/AuthCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

// First-time owner setup. Not linked from anywhere; the database accepts only the company owner's email.
export const Route = createFileRoute("/admin/setup")({
  beforeLoad: async () => {
    // Loaded on demand so public pages never download the backend client.
    const { supabase: client } = await import("@/integrations/supabase/client");
    const { data } = await client.auth.getSession();
    if (data.session) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Admin setup | Unicare Medical Solutions" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: SetupPage,
});

const schema = z.object({
  email: z.string().trim().email("Please enter a valid email.").max(255),
  password: z.string().min(8, "Password must be at least 8 characters.").max(72, "Password must be 72 characters or fewer."),
});

function SetupPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
    setError("");
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Please check the form."); return; }
    if (parsed.data.password !== String(form.get("confirm") ?? "")) { setError("The two passwords do not match."); return; }
    setBusy(true);
    const { data, error: failed } = await supabase.auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { emailRedirectTo: `${window.location.origin}/admin/login` } });
    setBusy(false);
    if (failed) {
      setError(/password/i.test(failed.message) ? "Please choose a stronger password." : "An account cannot be created for this email address.");
      return;
    }
    if (data.session) { await navigate({ to: "/admin", replace: true }); return; }
    setDone(true);
  }

  if (done) {
    return (
      <AuthCard title="Check your email" intro="We sent a confirmation link to your email address. Open it, then sign in with the password you just chose.">
        <Link to="/admin/login" className="text-sm text-brand-blue underline-offset-2 hover:underline">Go to sign in</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Admin setup" intro="Create the owner account. Only the company's registered email address is accepted.">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <div><label className={adminLabel} htmlFor="setup-email">Email</label><input id="setup-email" name="email" type="email" autoComplete="username" className={adminField} /></div>
        <div><label className={adminLabel} htmlFor="setup-password">Choose a password</label><input id="setup-password" name="password" type="password" autoComplete="new-password" className={adminField} /></div>
        <div><label className={adminLabel} htmlFor="setup-confirm">Repeat the password</label><input id="setup-confirm" name="confirm" type="password" autoComplete="new-password" className={adminField} /></div>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" disabled={busy} className="w-full rounded-sm">{busy ? "Please wait…" : "Create account"}</Button>
        <Link to="/admin/login" className="text-sm text-brand-blue underline-offset-2 hover:underline">Back to sign in</Link>
      </form>
    </AuthCard>
  );
}
