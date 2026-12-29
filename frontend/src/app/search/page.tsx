"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import BookingFlow from "@/components/BookingFlow";

type Trip = {
  _id: string; fare: number; departureAt: string; arrivalAt: string;
  routeId?: { name: string; startPoint?: { name: string }; endPoint?: { name: string } };
  busId?: { name: string; registrationNumber: string };
  operatorId?: { name: string };
  seats?: { available: number; held: number; sold: number };
};

export default function SearchPage() {
  const [stoppages, setStoppages] = useState<{ _id: string; name: string }[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/v1/city/stoppages").then((r) => r.json()).then((j) => setStoppages(j.data ?? [])).catch(() => undefined);
    const params = new URLSearchParams(window.location.search);
    if (params.get("from")) setFrom(params.get("from")!);
    if (params.get("to")) setTo(params.get("to")!);
    if (params.get("date")) setDate(params.get("date")!);
  }, []);

  const search = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true); setError("");
    const params = new URLSearchParams();
    const rid = new URLSearchParams(window.location.search).get("routeId");
    if (rid) params.set("routeId", rid);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (date) params.set("date", date);
    try {
      const res = await fetch(`/api/trips?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Search failed");
      setTrips(json.data ?? []);
      setSelectedTrip("");
    } catch (err) { setError(err instanceof Error ? err.message : "Search failed"); }
    finally { setLoading(false); }
  }, [from, to, date]);

  useEffect(() => { search(); }, [search]);

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="text-3xl font-black sm:text-4xl">Find your bus</h1>
      <p className="mt-2 text-sm text-muted-foreground">Search scheduled trips by origin, destination and travel date.</p>
      <form onSubmit={search} className="mt-7 grid gap-3 rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl sm:grid-cols-4">
        <select value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm"><option value="">All origins</option>{stoppages.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
        <select value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm"><option value="">All destinations</option>{stoppages.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
        <button disabled={loading} className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold disabled:opacity-50">{loading ? "Searching..." : "Search trips"}</button>
      </form>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      <section className="mt-8 space-y-4">
        {trips.length === 0 && !loading ? <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center text-muted-foreground">No scheduled trips match your search.</div> : trips.map((trip) => (
          <div key={trip._id} className="rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">{trip.operatorId?.name ?? "BUS JATRA"}</p>
                <h2 className="mt-1 text-lg font-bold">{trip.routeId?.startPoint?.name ?? "Origin"} → {trip.routeId?.endPoint?.name ?? "Destination"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{trip.busId?.name ?? "Bus"} · {trip.busId?.registrationNumber ?? ""} · {new Date(trip.departureAt).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-emerald-300">৳{trip.fare}</p>
                <p className="text-xs text-muted-foreground">{trip.seats?.available ?? 0} seats available</p>
                <button onClick={() => setSelectedTrip(selectedTrip === trip._id ? "" : trip._id)} className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20">
                  {selectedTrip === trip._id ? "Hide seats" : "Select seats"}
                </button>
              </div>
            </div>
            {selectedTrip === trip._id && <div className="mt-5 border-t border-white/10 pt-5"><BookingFlow tripId={trip._id} mode="online" /></div>}
          </div>
        ))}
      </section>
      <p className="mt-8 text-xs text-muted-foreground">Need a counter ticket? <Link className="font-bold text-emerald-300 underline" href="/counter">Counter portal</Link></p>
    </main>
  );
}
