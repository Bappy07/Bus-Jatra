"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TicketView, { type TicketData } from "@/components/TicketView";
import BookingFlow from "@/components/BookingFlow";
import { authClient } from "@/lib/auth-client";

type Trip = { _id: string; fare: number; departureAt: string; routeId?: { name: string; startPoint?: { name: string }; endPoint?: { name: string } }; busId?: { name: string; registrationNumber: string }; seats?: { available: number } };
type Sale = TicketData & { _id: string; createdAt: string };

export default function CounterPage() {
  const { data: session, isPending } = authClient.useSession();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [summary, setSummary] = useState({ ticketsToday: 0, revenueToday: 0 });
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [t, s] = await Promise.all([
      fetch("/api/trips", { cache: "no-store" }).then((r) => r.json()),
      fetch(`/api/counter/sales${query.trim() ? `?query=${encodeURIComponent(query.trim())}` : ""}`, { cache: "no-store" }).then((r) => r.json()),
    ]);
    setTrips(t.data ?? []);
    setSales(s.data?.sales ?? []);
    setSummary({ ticketsToday: s.data?.ticketsToday ?? 0, revenueToday: s.data?.revenueToday ?? 0 });
    setError(s.success === false ? s.message : "");
  }
  useEffect(() => { if (session) load(); }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isPending) return <main className="p-10 text-center">Loading...</main>;
  if (!session) return <main className="mx-auto max-w-lg px-5 py-20 text-center"><h1 className="text-3xl font-black">Counter staff sign in</h1><Link href="/login" className="mt-6 inline-block rounded-xl bg-emerald-500 px-6 py-3 font-bold">Login</Link></main>;

  const filtered = sales.filter((s) => {
    const q = query.trim().toLowerCase();
    return !q || s.reference.toLowerCase().includes(q) || s.ticketNumber.toLowerCase().includes(q) || s.passenger.phone.includes(q) || s.passenger.name.toLowerCase().includes(q);
  });

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-3xl font-black">Ticket Counter</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sell walk-in cash tickets, reprint receipts and review daily sales.</p>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-400/20 bg-white/[0.05] p-5"><p className="text-xs uppercase text-muted-foreground">Tickets today</p><p className="mt-2 text-3xl font-black text-emerald-300">{summary.ticketsToday}</p></div>
        <div className="rounded-2xl border border-rose-400/20 bg-white/[0.05] p-5"><p className="text-xs uppercase text-muted-foreground">Counter sales today</p><p className="mt-2 text-3xl font-black text-rose-300">৳{summary.revenueToday}</p></div>
      </div>
      <section className="mt-9">
        <h2 className="text-xl font-bold">Available trips</h2>
        <div className="mt-4 space-y-3">{trips.length === 0 ? <p className="text-sm text-muted-foreground">No active trips.</p> : trips.map((t) => (
          <div key={t._id} className="rounded-2xl border border-white/15 bg-white/[0.05] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">{t.routeId?.startPoint?.name ?? "Origin"} → {t.routeId?.endPoint?.name ?? "Destination"}</p><p className="text-xs text-muted-foreground">{new Date(t.departureAt).toLocaleString()} · {t.busId?.registrationNumber ?? ""} · ৳{t.fare} · {t.seats?.available ?? 0} available</p></div>
              <button onClick={() => setSelectedTrip(selectedTrip === t._id ? "" : t._id)} className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold">{selectedTrip === t._id ? "Close" : "Sell ticket"}</button></div>
            {selectedTrip === t._id && <div className="mt-4 border-t border-white/10 pt-4"><BookingFlow tripId={t._id} mode="cash" /></div>}
          </div>
        ))}</div>
      </section>
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Sales &amp; reprint</h2><form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Reference, ticket, phone, name..." className="rounded-xl border border-white/15 bg-black/20 px-4 py-2.5 text-sm" /><button className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold">Search</button></form></div>
        <div className="mt-4 space-y-5">{filtered.length === 0 ? <p className="text-sm text-muted-foreground">No matching counter sales.</p> : filtered.map((b) => <TicketView key={b._id} ticket={b} />)}</div>
      </section>
    </main>
  );
}
