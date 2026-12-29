"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Seat = { seatLabel: string; status: "available" | "held" | "sold" };

export default function BookingFlow({ tripId, mode }: { tripId: string; mode: "online" | "cash" }) {
  const router = useRouter();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [reference, setReference] = useState("");

  const loadSeats = useCallback(async () => {
    const res = await fetch(`/api/trips/${tripId}/seats`, { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setSeats(json.data ?? []);
    else setError(json.message || "Unable to load seats");
  }, [tripId]);
  useEffect(() => { loadSeats(); }, [loadSeats]);

  function toggle(label: string) {
    setSelected((cur) => cur.includes(label) ? cur.filter((s) => s !== label) : cur.length < 8 ? [...cur, label] : cur);
  }

  async function retryPayment() {
    if (!reference) return;
    setError(""); setMessage(""); setLoading(true);
    try {
      const pay = await fetch("/api/payments/sslcommerz/initiate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const payJson = await pay.json();
      if (!pay.ok || !payJson.success) {
        setError(payJson.message || "Unable to restart online payment");
        return;
      }
      window.location.href = payJson.GatewayPageURL;
    } catch { setError("Network error while starting online payment"); }
    finally { setLoading(false); }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage(""); setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId, seats: selected, passenger: { name, phone, email: email || undefined }, paymentMethod: mode }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) { setError(json.message || "Booking failed"); await loadSeats(); setSelected([]); return; }
      setReference(json.data.reference);
      if (mode === "online") {
        const pay = await fetch("/api/payments/sslcommerz/initiate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: json.data.reference }) });
        const payJson = await pay.json();
        if (!pay.ok || !payJson.success) {
          setMessage("Booking created, but online payment could not start: " + (payJson.message || "gateway unavailable"));
        } else {
          window.location.href = payJson.GatewayPageURL;
          return;
        }
      } else {
        setMessage("Cash ticket sold successfully.");
        router.refresh();
      }
      await loadSeats(); setSelected([]);
    } catch { setError("Network error while booking"); }
    finally { setLoading(false); }
  }

  return (
    <section className="rounded-2xl border border-emerald-400/20 bg-white/[0.05] p-5 backdrop-blur-xl sm:p-6">
      <h2 className="text-lg font-bold">Select seats &amp; passenger details</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {seats.length === 0 ? <p className="text-sm text-muted-foreground">No seat inventory found for this trip.</p> : seats.map((s) => (
          <button key={s.seatLabel} type="button" disabled={s.status !== "available"} onClick={() => toggle(s.seatLabel)}
            className={`min-w-12 rounded-lg border px-3 py-2 text-xs font-bold transition ${s.status === "sold" ? "cursor-not-allowed border-rose-400/20 bg-rose-500/15 text-rose-300" : s.status === "held" ? "cursor-not-allowed border-amber-400/30 bg-amber-500/15 text-amber-200" : selected.includes(s.seatLabel) ? "border-emerald-300 bg-emerald-500 text-white" : "border-white/15 bg-white/[0.06] hover:border-emerald-300/50"}`}>
            {s.seatLabel}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-3">
        <input required minLength={2} placeholder="Passenger name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
        <input required placeholder="Phone (01XXXXXXXXX)" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
        <input type="email" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
        <div className="sm:col-span-3 flex flex-wrap items-center gap-4">
          <button disabled={loading || selected.length === 0} className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 text-sm font-bold disabled:opacity-50">
            {loading ? "Processing..." : mode === "cash" ? `Sell ${selected.length} seat(s) · Cash` : `Book ${selected.length} seat(s) · Pay Online`}
          </button>
          <button type="button" onClick={loadSeats} className="text-xs font-semibold text-emerald-300 hover:underline">Refresh seats</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
      {message && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"><span>{message}</span>{reference && <><Link className="font-bold underline" href={`/tickets/${reference}`}>View ticket</Link>{mode === "online" && <button type="button" disabled={loading} onClick={retryPayment} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">Retry online payment</button>}</>}</div>}
    </section>
  );
}
