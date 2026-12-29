"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Activity, ArrowUpRight, BusFront, Clock, CreditCard, LayoutDashboard,
  LogOut, MapPin, RefreshCw, Route, ShieldCheck, Ticket, Users, Wallet,
} from "lucide-react";

type Dashboard = {
  counts: Record<string, number>;
  revenue: Record<string, number>;
  bookings: Record<string, unknown>[];
  payments: Record<string, unknown>[];
  refunds: Record<string, unknown>[];
  audit: Record<string, unknown>[];
};
type Reports = {
  daily: { date: string; bookings: number; revenue: number; cancelled: number }[];
  summary: Record<string, number>;
};

const modules = [
  { title: "Operators", desc: "Manage bus operators and contact details", href: "/admin/operators", icon: ShieldCheck },
  { title: "Buses & Seat Layouts", desc: "Register buses and configure seat maps", href: "/admin/buses", icon: BusFront },
  { title: "Trips & Fares", desc: "Schedule trips, fares and activation", href: "/admin/trips", icon: Clock },
  { title: "Counter Staff", desc: "Create and manage ticket counter accounts", href: "/admin/counter-staff", icon: Users },
  { title: "Stoppages", desc: "Verify and manage bus stop locations", href: "/admin/stoppages", icon: MapPin },
  { title: "Routes", desc: "Manage routes and connected stoppages", href: "/admin/routes", icon: Route },
  { title: "Bookings & Monitoring", desc: "Bookings, payments, refunds and ticket verification", href: "/admin/monitoring", icon: Ticket },
  { title: "Reports & Analytics", desc: "Revenue, counter sales, passengers and CSV export", href: "/admin/reports", icon: Activity },
  { title: "System Settings", desc: "Booking window, cancellation policy and support info", href: "/admin/settings", icon: CreditCard },
];

export default function AdminDashboard() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [reports, setReports] = useState<Reports | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dRes, rRes] = await Promise.all([
        fetch("/api/admin/dashboard", { cache: "no-store" }),
        fetch("/api/admin/reports", { cache: "no-store" }),
      ]);
      const d = await dRes.json();
      const r = await rRes.json();
      if (!dRes.ok || !d.success) throw new Error(d.message || "Unable to load dashboard data");
      setDashboard(d.data);
      setReports(r.success ? r.data : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && !session) router.replace("/admin/login");
  }, [isPending, session, router]);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  async function handleLogout() {
    await authClient.signOut();
    router.replace("/admin/login");
  }

  if (isPending || !session) {
    return <main className="flex min-h-[60vh] items-center justify-center"><p className="text-sm text-muted-foreground">Loading BUS JATRA...</p></main>;
  }

  const c = dashboard?.counts ?? {};
  const rev = dashboard?.revenue ?? {};
  const chart = reports?.daily ?? [];
  const maxRev = Math.max(1, ...chart.map((d) => d.revenue));

  const stats = [
    { title: "Total Revenue", value: `৳${rev.total ?? 0}`, sub: `Today ৳${rev.today ?? 0}`, icon: Wallet },
    { title: "Total Bookings", value: c.bookings ?? "—", sub: `${c.todayBookings ?? 0} today · ${c.confirmed ?? 0} confirmed`, icon: Ticket },
    { title: "Active Trips", value: c.trips ?? "—", sub: `${c.buses ?? 0} buses · ${c.operators ?? 0} operators`, icon: BusFront },
    { title: "Counter Staff", value: c.counterStaff ?? "—", sub: `Cash sales ৳${rev.counterSales ?? 0}`, icon: Users },
    { title: "Cancelled", value: c.cancelled ?? "—", sub: `${dashboard?.refunds?.length ?? 0} refund records`, icon: ShieldCheck },
    { title: "Routes / Stoppages", value: `${c.routes ?? "—"} / ${c.stoppages ?? "—"}`, sub: `Online sales ৳${rev.onlineSales ?? 0}`, icon: Route },
  ];

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <section className="flex flex-wrap items-end justify-between gap-5 rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 via-white/[0.05] to-rose-500/10 p-7 backdrop-blur-2xl">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[3px] text-emerald-300"><LayoutDashboard size={14} /> Super Admin</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">BUS JATRA Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">Live MongoDB data · Signed in as {session.user.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={load} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-semibold disabled:opacity-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh</button>
          <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300"><LogOut size={16} /> Logout</button>
        </div>
      </section>

      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error} <Link href="/admin/login" className="underline">Sign in again</Link></p>}

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-muted-foreground">{s.title}</p><Icon size={20} className="text-emerald-300" /></div>
              <p className="mt-4 text-3xl font-black">{loading ? "—" : s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.sub}</p>
            </div>
          );
        })}
      </section>

      <section className="mt-10 rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Last 14 Days Revenue</h2>
          <Link href="/admin/reports" className="text-xs font-bold text-emerald-300 hover:underline">Full reports →</Link>
        </div>
        <div className="mt-6 flex h-44 items-end gap-2">
          {chart.map((d) => (
            <div key={d.date} className="group flex flex-1 flex-col items-center justify-end gap-2" title={`${d.date}: ৳${d.revenue} · ${d.bookings} bookings`}>
              <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">৳{d.revenue}</span>
              <div className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-emerald-500/80 to-rose-400/80 transition group-hover:opacity-100" style={{ height: `${Math.max(4, (d.revenue / maxRev) * 100)}%` }} />
              <span className="text-[9px] text-muted-foreground">{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold">Management Center</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.href} href={m.href} className="group rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-emerald-400/35 hover:bg-white/[0.08]">
                <div className="flex items-start justify-between"><div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3"><Icon size={22} className="text-emerald-300" /></div><ArrowUpRight size={18} className="text-muted-foreground transition group-hover:text-emerald-300" /></div>
                <h3 className="mt-4 font-bold">{m.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{m.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between"><h2 className="font-bold">Recent Bookings</h2><Link href="/admin/monitoring" className="text-xs font-bold text-emerald-300 hover:underline">View all →</Link></div>
          <table className="mt-4 w-full text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-2">Reference</th><th className="py-2">Passenger</th><th className="py-2">Amount</th><th className="py-2">Status</th></tr></thead><tbody>
            {(dashboard?.bookings ?? []).slice(0, 8).map((b) => <tr key={String(b._id)} className="border-t border-white/10"><td className="py-2 font-bold">{String(b.reference)}</td><td className="py-2">{String((b.passenger as { name?: string })?.name ?? "—")}</td><td className="py-2">৳{String(b.amount)}</td><td className="py-2">{String(b.status)}</td></tr>)}
            {!dashboard?.bookings?.length && <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No bookings yet</td></tr>}
          </tbody></table>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between"><h2 className="font-bold">Audit Trail</h2><Link href="/admin/reports" className="text-xs font-bold text-emerald-300 hover:underline">More →</Link></div>
          <div className="mt-4 space-y-3">
            {(dashboard?.audit ?? []).slice(0, 8).map((a) => <div key={String(a._id)} className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs"><div><p className="font-bold">{String(a.action)}</p><p className="text-muted-foreground">{String(a.actorEmail)} · {String(a.entityType)}</p></div><span className="text-muted-foreground">{new Date(String(a.createdAt)).toLocaleString()}</span></div>)}
            {!dashboard?.audit?.length && <p className="py-6 text-center text-muted-foreground">No audit events yet</p>}
          </div>
        </div>
      </section>
    </main>
  );
}
