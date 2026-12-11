import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminError, adminField, adminLabel } from "@/components/admin/AuthCard";
import { AdminPage, AdminsOnly, liveNote } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { errorText, maybe, must } from "@/lib/admin/cms";

export const Route = createFileRoute("/admin/_panel/settings")({ component: SettingsPage, errorComponent: () => <AdminError /> });

const SOCIAL = [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["indiamart", "IndiaMART"], ["x", "X (Twitter)"]] as const;
const TEXT = [
  ["company_name", "Company name", true], ["phone", "Main phone", true], ["secondary_phone", "Second phone", true], ["whatsapp", "WhatsApp number (digits with country code)", true],
  ["email", "Main email", true], ["secondary_email", "Second email (optional)", false], ["working_hours", "Working hours", true], ["gst_number", "GST number (optional)", false],
] as const;
const AREAS = [["office_address", "Office address"], ["works_address", "Works address"], ["footer_description", "Footer text"]] as const;
const CODES = [["gsc_verification", "Google Search Console verification code"], ["bing_verification", "Bing verification code (optional)"], ["ga4_id", "Google Analytics ID (G-XXXXXXX, optional)"]] as const;
type Form = Record<string, string>;

const query = { queryKey: ["admin", "settings"], queryFn: async () => maybe(await supabase.from("cms_site_settings").select("*").eq("id", "main").maybeSingle(), "Loading settings") };

function SettingsPage() {
  const { admin } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const settings = useQuery({ ...query, enabled: admin.isAdmin });
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!settings.data || form) return;
    const row = settings.data as unknown as Record<string, unknown>;
    const links = (row["social_links"] ?? {}) as Record<string, unknown>;
    setForm({
      ...Object.fromEntries([...TEXT, ...AREAS, ...CODES].map(([key]) => [key, typeof row[key] === "string" ? (row[key] as string) : ""])),
      ...Object.fromEntries(SOCIAL.map(([key]) => [`social_${key}`, typeof links[key] === "string" ? (links[key] as string) : ""])),
    });
  }, [settings.data, form]);
  if (!admin.isAdmin) return <AdminPage title="Site settings"><AdminsOnly /></AdminPage>;
  if (settings.isError) return <AdminPage title="Site settings"><AdminError /></AdminPage>;
  if (!form) return <AdminPage title="Site settings"><p className="text-sm text-muted-foreground">Loading…</p></AdminPage>;
  const value = (key: string) => form[key] ?? "";
  const set = (key: string, next: string) => setForm({ ...form, [key]: next });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    for (const [key, label, required] of TEXT) if (required && !value(key).trim()) return void toast.error(`${label.split(" (")[0]} cannot be empty.`);
    for (const [key, label] of AREAS) if (!value(key).trim()) return void toast.error(`${label} cannot be empty.`);
    const social: Record<string, string> = {};
    for (const [key, label] of SOCIAL) {
      const url = value(`social_${key}`).trim();
      if (!url) continue;
      if (!/^https:\/\/[^\s"<>]+$/.test(url)) return void toast.error(`${label} link must start with https://`);
      social[key] = url;
    }
    const text = (key: string) => value(key).trim();
    const optional = (key: string) => text(key) || null;
    if (text("ga4_id") && !/^G-[A-Z0-9]{4,20}$/.test(text("ga4_id"))) return void toast.error("Google Analytics ID should look like G-XXXXXXXXXX.");
    if (text("gsc_verification") && !/^[A-Za-z0-9_-]{10,100}$/.test(text("gsc_verification"))) return void toast.error("Enter only the Search Console code itself, without the meta tag around it.");
    setBusy(true);
    try {
      must(await supabase.from("cms_site_settings").update({
        company_name: text("company_name"), phone: text("phone"), secondary_phone: text("secondary_phone"), whatsapp: text("whatsapp").replace(/\D/g, ""), email: text("email"),
        secondary_email: optional("secondary_email"), working_hours: text("working_hours"), gst_number: optional("gst_number"), office_address: text("office_address"), works_address: text("works_address"),
        footer_description: text("footer_description"), gsc_verification: optional("gsc_verification"), bing_verification: optional("bing_verification"), ga4_id: optional("ga4_id"), social_links: social,
      }).eq("id", "main"), "Saving settings");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Settings saved");
    } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
  }
  const input = (key: string, label: string) => <div key={key}><label htmlFor={`s-${key}`} className={adminLabel}>{label}</label><input id={`s-${key}`} value={value(key)} onChange={(e) => set(key, e.target.value)} maxLength={300} className={adminField} /></div>;
  const group = "grid gap-4 border border-border bg-card p-5 sm:grid-cols-2";
  return (
    <AdminPage title="Site settings" intro={`These details feed the header, footer, contact details and the company information read by Google. ${liveNote}`}>
      <form onSubmit={save} className="max-w-4xl space-y-6">
        <section className={group}><h2 className="font-display text-lg font-semibold sm:col-span-2">Contact details</h2>{TEXT.map(([key, label]) => input(key, label))}
          {AREAS.map(([key, label]) => <div key={key} className="sm:col-span-2"><label htmlFor={`s-${key}`} className={adminLabel}>{label}</label><textarea id={`s-${key}`} rows={2} value={value(key)} onChange={(e) => set(key, e.target.value)} className={adminField} /></div>)}
        </section>
        <section className={group}><h2 className="font-display text-lg font-semibold sm:col-span-2">Social profiles</h2><p className="text-sm text-muted-foreground sm:col-span-2">Only add the company's own, real profile links. They are listed in the company information read by Google.</p>{SOCIAL.map(([key, label]) => input(`social_${key}`, `${label} link`))}</section>
        <section className={group}><h2 className="font-display text-lg font-semibold sm:col-span-2">Google and tracking codes</h2>{CODES.map(([key, label]) => input(key, label))}</section>
        <Button type="submit" disabled={busy} className="rounded-sm">{busy ? "Saving…" : "Save settings"}</Button>
      </form>
    </AdminPage>
  );
}
