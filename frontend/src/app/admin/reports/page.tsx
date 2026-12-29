"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

type Data = {
  summary: Record<string, number>;
  daily: { date: string; bookings: number; revenue: number; cancelled: number }[];
  counters: { counterId: string; soldBy: string; tickets: number; revenue: number }[];
  passengers: Record<string, unknown>[];
  staff: Record<string, unknown>[];
  refunds: Record<string, unknown>[];
  audit: Record<string, unknown>[];
};

export default function AdminReportsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    fetch("/api/admin/reports", { cache: "no-store" }).then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Unable to load reports");
      setData(j.data);
    }).catch((e) => setError(e instanceof Error ? e.message : "Unable to load reports"));
  }, [session]);

  if (isPending) return <main className="p-10 text-center text-muted-foreground">Loading...</main>;
  if (!session) return <main className="mx-auto max-w-lg px-5 py-20 text-center"><h1 className="text-3xl font-black">Super Admin sign in required</h1><Link href="/admin/login" className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 font-bold text-white">Admin login</Link></main>;

  const s = data?.summary ?? {};
  const max = Math.max(1, ...(data?.daily ?? []).map((d) => d.revenue));

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-black">Revenue &amp; Counter Reports</h1><p className="mt-1 text-sm text-muted-foreground">Computed from real MongoDB records</p></div>
        <div className="flex flex-wrap gap-2 text-xs font-bold"><Link href="/admin" className="rounded-lg border border-white/15 px-3 py-2">Dashboard</Link><Link href="/admin/monitoring" className="rounded-lg border border-white/15 px-3 py-2">Monitoring</Link><a href="/api/admin/reports?format=csv" className="rounded-lg bg-gradient-to-r from-emerald-500 to-rose-500 px-4 py-2 text-white">Download CSV</a></div>
      </div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: `৳${s.totalRevenue ?? 0}` },
          { label: "Online Revenue", value: `৳${s.onlineRevenue ?? 0}` },
          { label: "Counter Cash Sales", value: `৳${s.cashRevenue ?? 0}` },
          { label: "Cancelled Bookings", value: String(s.cancelledBookings ?? 0) },
          { label: "Pending Refunds", value: String(s.refundsPending ?? 0) },
          { label: "Processed Refunds", value: `৳${s.refundsAmount ?? 0}` },
          { label: "Failed Payments", value: String(s.failedPayments ?? 0) },
          { label: "Total Bookings", value: String(s.totalBookings ?? 0) },
        ].map((k) => <div key={k.label} className="rounded-2xl border border-white/15 bg-white/[0.05] p-5"><p className="text-xs uppercase text-muted-foreground">{k.label}</p><p className="mt-2 text-2xl font-black">{k.value}</p></div>)}
      </section>

      <section className="mt-8 rounded-2xl border border-white/15 bg-white/[0.05] p-6">
        <h2 className="font-bold">Daily Revenue &amp; Bookings (14 days)</h2>
        <div className="mt-6 flex h-48 items-end gap-2">
          {(data?.daily ?? []).map((d) => <div key={d.date} className="group flex flex-1 flex-col items-center justify-end gap-1" title={`${d.date}: ৳${d.revenue} · ${d.bookings} bookings · ${d.cancelled} cancelled`}><span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">৳{d.revenue}</span><div className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-emerald-500/80 to-rose-400/80" style={{ height: `${Math.max(3, (d.revenue / max) * 100)}%` }} /><span className="text-[9px] text-muted-foreground">{d.date.slice(5)}</span></div>)}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] p-5">
          <h2 className="font-bold">Counter Sales Breakdown</h2>
          <table className="mt-4 w-full text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-2">Counter</th><th className="py-2">Sold By</th><th className="py-2">Tickets</th><th className="py-2">Revenue</th></tr></thead><tbody>
            {(data?.counters ?? []).map((c) => <tr key={`${c.counterId}-${c.soldBy}`} className="border-t border-white/10"><td className="py-2 font-bold">{c.counterId}</td><td className="py-2">{c.soldBy}</td><td className="py-2">{c.tickets}</td><td className="py-2">৳{c.revenue}</td></tr>)}
            {!data?.counters?.length && <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No counter sales yet</td></tr>}
          </tbody></table>
        </section>
        <section className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] p-5">
          <h2 className="font-bold">Passenger Accounts</h2>
          <table className="mt-4 w-full text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-2">Name</th><th className="py-2">Email</th><th className="py-2">Joined</th></tr></thead><tbody>
            {(data?.passengers ?? []).map((p) => <tr key={String(p._id)} className="border-t border-white/10"><td className="py-2 font-bold">{String(p.name ?? "—")}</td><td className="py-2">{String(p.email ?? "—")}</td><td className="py-2">{p.createdAt ? new Date(String(p.createdAt)).toLocaleDateString() : "—"}</td></tr>)}
            {!data?.passengers?.length && <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No passengers yet</td></tr>}
          </tbody></table>
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-white/15 bg-white/[0.05] p-5">
        <h2 className="font-bold">Recent Audit Logs</h2>
        <div className="mt-4 space-y-3">{(data?.audit ?? []).slice(0, 20).map((a) => <div key={String(a._id)} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs"><div><span className="font-bold">{String(a.action)}</span> <span className="text-muted-foreground">by {String(a.actorEmail)} ({String(a.actorRole)})</span></div><span className="text-muted-foreground">{new Date(String(a.createdAt)).toLocaleString()}</span></div>)}
          {!data?.audit?.length && <p className="py-6 text-center text-muted-foreground">No audit events yet</p>}
        </div>
      </section>
    </main>
  );
}
