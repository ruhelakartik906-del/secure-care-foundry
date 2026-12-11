import { useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { AuthCard, adminField, adminLabel } from "@/components/admin/AuthCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/login")({
  beforeLoad: async () => {
    // Loaded on demand so public pages never download the backend client.
    const { supabase: client } = await import("@/integrations/supabase/client");
    const { data } = await client.auth.getSession();
    if (data.session) throw redirect({ to: "/admin" });
  },
  head: () => ({ meta: [{ title: "Admin sign in | Unicare Medical Solutions" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: LoginPage,
});

const emailSchema = z.string().trim().email("Please enter a valid email").max(255);

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = emailSchema.safeParse(form.get("email"));
    setError("");
    setNotice("");
    if (!email.success) { setError("Please enter a valid email."); return; }
    setBusy(true);
    if (mode === "forgot") {
      const { error: failed } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/admin/reset-password` });
      setBusy(false);
      if (failed) { setError("The reset email could not be sent. Please try again in a few minutes."); return; }
      setNotice("If this email has an account, a password reset link has been sent to it.");
      return;
    }
    const password = String(form.get("password") ?? "");
    if (!password) { setBusy(false); setError("Please enter your password."); return; }
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.data, password });
    setBusy(false);
    if (failed) {
      setError(/confirm/i.test(failed.message) ? "Please confirm your email first, using the link we sent you." : "Email or password is incorrect.");
      return;
    }
    await navigate({ to: "/admin", replace: true });
  }

  return (
    <AuthCard title={mode === "login" ? "Admin sign in" : "Reset password"} {...(mode === "forgot" ? { intro: "Enter your email and we will send you a link to choose a new password." } : {})}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <div><label className={adminLabel} htmlFor="admin-email">Email</label><input id="admin-email" name="email" type="email" autoComplete="username" className={adminField} /></div>
        {mode === "login" ? <div><label className={adminLabel} htmlFor="admin-password">Password</label><input id="admin-password" name="password" type="password" autoComplete="current-password" className={adminField} /></div> : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        {notice ? <p role="status" className="text-sm text-foreground">{notice}</p> : null}
        <Button type="submit" disabled={busy} className="w-full rounded-sm">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Send reset link"}</Button>
        <button type="button" className="text-left text-sm text-brand-blue underline-offset-2 hover:underline" onClick={() => { setMode(mode === "login" ? "forgot" : "login"); setError(""); setNotice(""); }}>
          {mode === "login" ? "Forgot password?" : "Back to sign in"}
        </button>
      </form>
    </AuthCard>
  );
}
