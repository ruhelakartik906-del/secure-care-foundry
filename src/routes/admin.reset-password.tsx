import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthCard, adminField, adminLabel } from "@/components/admin/AuthCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/reset-password")({
  head: () => ({ meta: [{ title: "Choose a new password | Unicare Medical Solutions" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) setReady("yes");
    });
    void supabase.auth.getSession().then(({ data: current }) => {
      if (active) setReady((state) => (current.session ? "yes" : state === "yes" ? "yes" : "no"));
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    setError("");
    if (password.length < 8 || password.length > 72) { setError("Password must be 8 to 72 characters."); return; }
    if (password !== String(form.get("confirm") ?? "")) { setError("The two passwords do not match."); return; }
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) { setError("The password could not be changed. Please request a new reset link."); return; }
    await navigate({ to: "/admin", replace: true });
  }

  if (ready === "checking") return <AuthCard title="Choose a new password"><p className="text-sm text-muted-foreground">Checking your reset link…</p></AuthCard>;
  if (ready === "no") {
    return (
      <AuthCard title="Reset link not valid" intro="This link has expired or was already used. Request a new one from the sign-in page.">
        <Link to="/admin/login" className="text-sm text-brand-blue underline-offset-2 hover:underline">Back to sign in</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <div><label className={adminLabel} htmlFor="reset-password">New password</label><input id="reset-password" name="password" type="password" autoComplete="new-password" className={adminField} /></div>
        <div><label className={adminLabel} htmlFor="reset-confirm">Repeat the new password</label><input id="reset-confirm" name="confirm" type="password" autoComplete="new-password" className={adminField} /></div>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" disabled={busy} className="w-full rounded-sm">{busy ? "Please wait…" : "Save new password"}</Button>
      </form>
    </AuthCard>
  );
}
