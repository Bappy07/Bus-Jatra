"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

type Row = Record<string, unknown>;
type VerifyResult = { valid?: boolean; status?: string; message?: string; data?: Row };

export default function AdminMonitoringPage() {
  const { data: session, isPending } = authClient.useSession();
  const [tab, setTab] = useState<"bookings" | "payments" | "refunds" | "verify">("bookings");
  const [data, setData] = useState<{ bookings: Row[]; payments: Row[]; refunds: Row[] }>({ bookings: [], payments: [], refunds: [] });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState("");
  const [code, setCode] = useState("");
  const [verify, setVerify] = useState<VerifyResult | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("query", query.trim());
    if (status !== "all") params.set("status", status);
    const res = await fetch(`/api/admin/bookings?${params.toString()}`, { cache: "no-store" });
    const json = await res.json();
    setData(res.ok ? json.data : { bookings: [], payments: [], refunds: [] });
    setError(res.ok ? "" : json.message || "Unable to load monitoring data");
  }, [query, status]);

  useEffect(() => { if (session) load(); }, [session, load]);

  async function markRefund(id: string, nextStatus: string) {
    const res = await fetch("/api/admin/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refundId: id, status: nextStatus }) });
    const json = await res.json();
    setError(res.ok ? "" : json.message || "Update failed");
    if (res.ok) load();
  }

  async function verifyTicket(e: React.FormEvent) {
    e.preventDefault(); setError(""); setVerify(null);
    const res = await fetch(`/api/tickets/verify?ticket=${encodeURIComponent(ticket.trim())}&code=${encodeURIComponent(code.trim())}`);
    setVerify(await res.json());
  }

  if (isPending) return <main className="p-10 text-center text-muted-foreground">Loading...</main>;
  if (!session) return <main className="mx-auto max-w-lg px-5 py-20 text-center"><h1 className="text-3xl font-black">Super Admin sign in required</h1><Link href="/admin/login" className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 font-bold text-white">Admin login</Link></main>;

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-black">Booking &amp; Payment Monitoring</h1><p className="mt-1 text-sm text-muted-foreground">Live records from MongoDB</p></div>
        <div className="flex flex-wrap gap-2 text-xs font-bold"><Link href="/admin" className="rounded-lg border border-white/15 px-3 py-2">Dashboard</Link><a href="/api/admin/reports?format=csv" className="rounded-lg bg-gradient-to-r from-emerald-500 to-rose-500 px-4 py-2 text-white">Export CSV</a></div>
      </div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-2">{(["bookings", "payments", "refunds", "verify"] as const).map((t) => (
        <button key={t} onClick={() => setTab(t)} className={`rounded-xl border px-4 py-2.5 text-sm font-bold capitalize ${tab === t ? "border-emerald-400/40 bg-emerald-500/20" : "border-white/15 bg-white/[0.04] text-muted-foreground"}`}>{t}</button>
      ))}</div>

      {tab !== "verify" && tab !== "refunds" && (
        <div className="mt-5 flex flex-wrap gap-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Reference, ticket, phone or passenger name" className="min-w-64 flex-1 rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
          {tab === "bookings" && <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm"><option value="all">All statuses</option>{["pending", "confirmed", "cancelled", "expired"].map((s) => <option key={s} value={s}>{s}</option>)}</select>}
        </div>
      )}

      <section className="mt-6 overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-xl">
        {tab === "bookings" && <table className="w-full min-w-[800px] text-left text-xs"><thead className="border-b border-white/10 uppercase text-muted-foreground"><tr><th className="p-4">Reference</th><th className="p-4">Passenger</th><th className="p-4">Route</th><th className="p-4">Seats</th><th className="p-4">Amount</th><th className="p-4">Method</th><th className="p-4">Status</th><th className="p-4">Counter</th></tr></thead><tbody>
          {data.bookings.map((b) => <tr key={String(b._id)} className="border-b border-white/5"><td className="p-4 font-bold">{String(b.reference)}</td><td className="p-4">{String((b.passenger as Row)?.name ?? "—")} · {String((b.passenger as Row)?.phone ?? "")}</td><td className="p-4">{String((b.tripId as Row)?.routeId && typeof b.tripId === "object" ? ((b.tripId as Row).routeId as Row)?.name ?? "—" : "—")}</td><td className="p-4">{Array.isArray(b.seats) ? b.seats.join(", ") : "—"}</td><td className="p-4">৳{String(b.amount)}</td><td className="p-4">{String(b.paymentMethod)} / {String(b.paymentStatus)}</td><td className="p-4 font-bold">{String(b.status)}</td><td className="p-4">{String(b.counterId ?? "—")}</td></tr>)}
          {!data.bookings.length && <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No matching bookings</td></tr>}
        </tbody></table>}

        {tab === "payments" && <table className="w-full min-w-[640px] text-left text-xs"><thead className="border-b border-white/10 uppercase text-muted-foreground"><tr><th className="p-4">Transaction ID</th><th className="p-4">Gateway</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Created</th></tr></thead><tbody>
          {data.payments.map((p) => <tr key={String(p._id)} className="border-b border-white/5"><td className="p-4 font-bold">{String(p.transactionId)}</td><td className="p-4">{String(p.gateway)}</td><td className="p-4">৳{String(p.amount)}</td><td className="p-4 font-bold">{String(p.status)}</td><td className="p-4">{new Date(String(p.createdAt)).toLocaleString()}</td></tr>)}
          {!data.payments.length && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No payment records</td></tr>}
        </tbody></table>}

        {tab === "refunds" && <table className="w-full min-w-[640px] text-left text-xs"><thead className="border-b border-white/10 uppercase text-muted-foreground"><tr><th className="p-4">Reference</th><th className="p-4">Amount</th><th className="p-4">Reason</th><th className="p-4">Requested By</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead><tbody>
          {data.refunds.map((r) => <tr key={String(r._id)} className="border-b border-white/5"><td className="p-4 font-bold">{String(r.reference)}</td><td className="p-4">৳{String(r.amount)}</td><td className="p-4">{String(r.reason)}</td><td className="p-4">{String(r.requestedBy)}</td><td className="p-4 font-bold">{String(r.status)}</td><td className="p-4 flex gap-2">{r.status !== "processed" && <button onClick={() => markRefund(String(r._id), "processed")} className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-white">Mark processed</button>}{r.status === "pending" && <button onClick={() => markRefund(String(r._id), "rejected")} className="rounded-lg border border-rose-400/30 px-3 py-1.5 font-bold text-rose-300">Reject</button>}</td></tr>)}
          {!data.refunds.length && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No refund requests</td></tr>}
        </tbody></table>}
      </section>

      {tab === "verify" && (
        <section className="mt-6 max-w-xl rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-xl">
          <h2 className="text-lg font-bold">Verify a ticket (QR / manual)</h2>
          <p className="mt-1 text-xs text-muted-foreground">Enter the ticket number and verification code printed on the ticket.</p>
          <form onSubmit={verifyTicket} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input required value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="TKT-YYYYMMDD-XXXXXX" className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Verification code" className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
            <button className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold text-white">Verify</button>
          </form>
          {verify && <div className={`mt-5 rounded-xl border p-4 text-sm ${verify.valid ? "border-emerald-400/30 bg-emerald-500/10" : "border-rose-400/30 bg-rose-500/10"}`}>{verify.valid ? `VALID · ${verify.status} · ${String((verify.data?.passenger as Row)?.name ?? "")} · Seats ${Array.isArray(verify.data?.seats) ? verify.data.seats.join(", ") : ""}` : verify.message || "Invalid ticket"}</div>}
        </section>
      )}
    </main>
  );
}
