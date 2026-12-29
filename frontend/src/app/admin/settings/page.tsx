"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

type Settings = {
  holdMinutes: number; bookingWindowMinutes: number; cancellationHours: number;
  fullRefundHours: number; supportPhone: string; supportEmail: string; maintenanceMode: boolean;
};

export default function AdminSettingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [form, setForm] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session) return;
    fetch("/api/admin/settings", { cache: "no-store" }).then((r) => r.json()).then((j) => setForm(j.data ?? null)).catch(() => setError("Unable to load settings"));
  }, [session]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true); setError(""); setMessage("");
    const res = await fetch("/api/admin/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const json = await res.json();
    setError(res.ok ? "" : json.message || "Unable to save settings");
    if (res.ok) { setForm(json.data); setMessage("Settings saved and applied to booking rules."); }
    setSaving(false);
  }

  if (isPending) return <main className="p-10 text-center text-muted-foreground">Loading...</main>;
  if (!session) return <main className="mx-auto max-w-lg px-5 py-20 text-center"><h1 className="text-3xl font-black">Super Admin sign in required</h1><Link href="/admin/login" className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 font-bold text-white">Admin login</Link></main>;

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-black">System Settings</h1><p className="mt-1 text-sm text-muted-foreground">Persisted in MongoDB and applied to live booking rules.</p></div><Link href="/admin" className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold">Dashboard</Link></div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {message && <p className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">{message}</p>}
      {form && <form onSubmit={save} className="mt-6 grid gap-4 rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-xl sm:grid-cols-2">
        <label className="text-xs font-semibold uppercase text-muted-foreground">Seat hold (minutes)<input type="number" min={1} max={60} value={form.holdMinutes} onChange={(e) => setForm({ ...form, holdMinutes: Number(e.target.value) })} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Booking cutoff before departure (minutes)<input type="number" min={0} max={240} value={form.bookingWindowMinutes} onChange={(e) => setForm({ ...form, bookingWindowMinutes: Number(e.target.value) })} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Passenger cancellation cutoff (hours)<input type="number" min={0} max={72} value={form.cancellationHours} onChange={(e) => setForm({ ...form, cancellationHours: Number(e.target.value) })} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Full refund threshold (hours)<input type="number" min={1} max={168} value={form.fullRefundHours} onChange={(e) => setForm({ ...form, fullRefundHours: Number(e.target.value) })} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Support phone<input value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} placeholder="+880..." className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Support email<input type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} placeholder="support@busjatra.com" className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" /></label>
        <label className="flex items-center gap-3 rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={form.maintenanceMode} onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} /> Pause new bookings for maintenance (Super Admin can still book)</label>
        <div className="sm:col-span-2"><button disabled={saving} className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save settings"}</button></div>
      </form>}
    </main>
  );
}
