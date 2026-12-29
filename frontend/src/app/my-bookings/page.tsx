"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TicketView, { type TicketData } from "@/components/TicketView";
import { authClient } from "@/lib/auth-client";

type Booking = TicketData & { _id?: string; createdAt: string; verificationCode?: string };

export default function MyBookingsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/bookings", { cache: "no-store" });
    const json = await res.json();
    setItems(res.ok ? json.data ?? [] : []);
    setError(res.ok ? "" : json.message || "Unable to load bookings");
    setLoading(false);
  }
  useEffect(() => { if (!isPending && session) load(); else if (!isPending) setLoading(false); }, [session, isPending]);

  async function cancel(reference: string) {
    const res = await fetch("/api/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference }) });
    const json = await res.json();
    setError(res.ok ? "" : json.message || "Cancellation failed");
    if (res.ok) load();
  }

  if (isPending) return <main className="p-10 text-center">Loading...</main>;
  if (!session) return <main className="mx-auto max-w-lg px-5 py-20 text-center"><h1 className="text-3xl font-black">Sign in to view your bookings</h1><Link href="/login" className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 font-bold">Login</Link></main>;

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-black">My Bookings</h1><p className="mt-1 text-sm text-muted-foreground">Your tickets and payment status.</p></div><Link href="/search" className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold">Book a trip</Link></div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {loading ? <p className="mt-8 text-muted-foreground">Loading bookings...</p> : items.length === 0 ? <p className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center text-muted-foreground">No bookings yet.</p> : (
        <div className="mt-8 space-y-8">{items.map((b) => (
          <div key={b._id ?? b.reference} className="space-y-3">
            <TicketView ticket={b} verificationCode={b.verificationCode} />
            <div className="flex flex-wrap gap-3">
              <Link href={`/tickets/${b.reference}`} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold hover:border-emerald-400/40">Open ticket page</Link>
              {b.status === "pending" && <button onClick={() => fetch("/api/payments/sslcommerz/initiate", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ reference: b.reference }) }).then((r)=>r.json()).then((j)=>j.GatewayPageURL ? window.location.href = j.GatewayPageURL : setError(j.message || "Payment could not start"))} className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold">Complete payment</button>}
              {["pending","confirmed"].includes(b.status) && <button onClick={() => cancel(b.reference)} className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-200">Cancel booking</button>}
            </div>
          </div>
        ))}</div>
      )}
    </main>
  );
}
