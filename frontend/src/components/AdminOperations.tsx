"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Tab = "operators" | "buses" | "trips" | "counter-staff";

export default function AdminOperations({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [operators, setOperators] = useState<{ _id: string; name: string; code: string }[]>([]);
  const [routes, setRoutes] = useState<{ _id: string; name: string }[]>([]);
  const [buses, setBuses] = useState<{ _id: string; name: string; registrationNumber: string }[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/${tab}`, { cache: "no-store" });
    const json = await res.json();
    setData(res.ok ? json.data ?? [] : []);
    setError(res.ok ? "" : json.message || "Unable to load data");
    if (tab === "buses" || tab === "trips") fetch("/api/admin/operators").then((r) => r.json()).then((j) => setOperators(j.data ?? [])).catch(() => undefined);
    if (tab === "trips") {
      fetch("/api/v1/city/routes").then((r) => r.json()).then((j) => setRoutes(j.data ?? [])).catch(() => undefined);
      fetch("/api/admin/buses").then((r) => r.json()).then((j) => setBuses(j.data ?? [])).catch(() => undefined);
    }
  }, [tab]);
  useEffect(() => { setForm({}); load(); }, [tab, load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    const payload: Record<string, unknown> = { ...form };
    if (tab === "buses") { payload.rows = Number(form.rows); payload.cols = Number(form.cols); }
    if (tab === "trips") {
      payload.fare = Number(form.fare);
      // Interpret staff input as Bangladesh local time (UTC+06:00).
      for (const key of ["departureAt", "arrivalAt"]) {
        const v = String(form[key] ?? "");
        if (v && !/[Z+-]\d\d:?\d\d$/.test(v)) payload[key] = `${v}:00+06:00`;
      }
    }
    const res = await fetch(`/api/admin/${tab}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const json = await res.json();
    if (!res.ok) { setError(json.message || "Save failed"); return; }
    setMessage(json.message || "Saved successfully"); setForm({}); load();
  }

  async function toggle(id: string, isActive: boolean) {
    const res = await fetch(`/api/admin/${tab}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !isActive }) });
    if (!res.ok) { const j = await res.json(); setError(j.message || "Update failed"); return; }
    load();
  }

  const fields: Record<Tab, { key: string; label: string; type?: string; placeholder?: string }[]> = {
    operators: [{ key: "name", label: "Operator name" }, { key: "code", label: "Short code" }, { key: "phone", label: "Phone" }],
    buses: [{ key: "operatorId", label: "Operator", placeholder: "Select operator", type: "select" }, { key: "name", label: "Bus name" }, { key: "registrationNumber", label: "Registration no." }, { key: "rows", label: "Seat rows", type: "number" }, { key: "cols", label: "Seats per row", type: "number" }],
    trips: [{ key: "routeId", label: "Route", type: "selectRoute" }, { key: "busId", label: "Bus", type: "selectBus" }, { key: "departureAt", label: "Departure", type: "datetime-local" }, { key: "arrivalAt", label: "Arrival", type: "datetime-local" }, { key: "fare", label: "Fare (BDT)", type: "number" }],
    "counter-staff": [{ key: "name", label: "Staff name" }, { key: "email", label: "Login email", type: "email" }, { key: "phone", label: "Phone" }, { key: "counterId", label: "Counter ID / location" }],
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black">Operations Management</h1>
        <nav className="flex flex-wrap gap-2 text-xs font-semibold">
          <Link href="/admin" className="rounded-lg border border-white/15 px-3 py-2 hover:border-emerald-400/40">Dashboard</Link>
          <Link href="/admin/monitoring" className="rounded-lg border border-white/15 px-3 py-2 hover:border-emerald-400/40">Monitoring</Link>
          <Link href="/admin/reports" className="rounded-lg border border-white/15 px-3 py-2 hover:border-emerald-400/40">Reports</Link>
          <Link href="/admin/settings" className="rounded-lg border border-white/15 px-3 py-2 hover:border-emerald-400/40">Settings</Link>
        </nav>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">{(["operators","buses","trips","counter-staff"] as Tab[]).map((t) => (
        <button key={t} onClick={() => setTab(t)} className={`rounded-xl border px-4 py-2.5 text-sm font-bold capitalize ${tab === t ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200" : "border-white/15 bg-white/[0.04] text-muted-foreground"}`}>{t.replace("-", " ")}</button>
      ))}</div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {message && <p className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">{message}</p>}
      <section className="mt-6 rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl">
        <h2 className="text-lg font-bold capitalize">Add {tab.replace("-", " ")}</h2>
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
          {fields[tab].map((f) => (
            <label key={f.key} className="text-xs font-semibold text-muted-foreground">{f.label}
              {f.type === "select" ? <select value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-sm text-white"><option value="">Select operator</option>{operators.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}</select>
              : f.type === "selectRoute" ? <select value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-sm"><option value="">Select route</option>{routes.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}</select>
              : f.type === "selectBus" ? <select value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-sm"><option value="">Select bus</option>{buses.map((b) => <option key={b._id} value={b._id}>{b.name} · {b.registrationNumber}</option>)}</select>
              : <input type={f.type ?? "text"} required value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-sm" />}
            </label>
          ))}
          <div className="sm:col-span-3"><button className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 text-sm font-bold">Save</button></div>
        </form>
      </section>
      <section className="mt-8 overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-xl">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="p-4">Record</th><th className="p-4">Details</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead>
          <tbody>{data.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No records yet.</td></tr> : data.map((row) => (
            <tr key={String(row._id)} className="border-b border-white/5">
              <td className="p-4 font-bold">{String(row.name ?? row.email ?? row.registrationNumber ?? row.reference ?? row._id)}</td>
              <td className="p-4 text-xs text-muted-foreground">{Object.entries(row).filter(([k]) => !["_id","name","email","isActive","createdAt","updatedAt","__v","password"].includes(k)).slice(0,3).map(([k,v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v)?.slice(0,50) : String(v)}`).join(" · ")}</td>
              <td className="p-4">{row.isActive === false ? "Inactive" : "Active"}</td>
              <td className="p-4">{typeof row.isActive === "boolean" ? <button onClick={() => toggle(String(row._id), row.isActive as boolean)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold hover:border-emerald-400/40">{row.isActive ? "Deactivate" : "Activate"}</button> : "—"}</td>
            </tr>
          ))}</tbody>
        </table>
      </section>
    </main>
  );
}
