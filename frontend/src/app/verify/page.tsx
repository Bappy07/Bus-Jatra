"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, QrCode } from "lucide-react";

type VerifyResult = { valid?: boolean; status?: string; message?: string; data?: Record<string, unknown> };

export default function VerifyPage() {
  const [ticket, setTicket] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("ticket");
    const c = params.get("code");
    if (t && c) { setTicket(t); setCode(c); run(t, c); }
  }, []);

  async function run(t: string, c: string) {
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch(`/api/tickets/verify?ticket=${encodeURIComponent(t)}&code=${encodeURIComponent(c)}`, { cache: "no-store" });
      setResult(await res.json());
    } catch { setError("Unable to verify ticket right now."); }
    finally { setLoading(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await run(ticket, code);
  }

  const b = result?.data;
  return (
    <main className="mx-auto max-w-2xl px-5 py-14">
      <div className="text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-rose-500 text-white"><QrCode size={30} /></div><h1 className="mt-5 text-3xl font-black">Verify a Ticket</h1><p className="mt-2 text-sm text-muted-foreground">Scan the QR code on a BUS JATRA ticket or enter its details to confirm authenticity.</p></div>
      <form onSubmit={submit} className="mt-8 grid gap-4 rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-xl sm:grid-cols-[1fr_1fr_auto]">
        <input required value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="TKT-YYYYMMDD-XXXXXX" className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
        <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Verification code" className="rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm" />
        <button disabled={loading} className="rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{loading ? "Checking..." : "Verify"}</button>
      </form>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {result && <section className={`mt-6 rounded-2xl border p-6 backdrop-blur-xl ${result.valid ? "border-emerald-400/30 bg-emerald-500/10" : "border-rose-400/30 bg-rose-500/10"}`}>
        <div className="flex items-center gap-3"><ShieldCheck size={24} className={result.valid ? "text-emerald-300" : "text-rose-300"} /><h2 className="text-xl font-black">{result.valid ? "Valid Ticket" : "Invalid or Cancelled Ticket"}</h2></div>
        {result.valid && b ? <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-xs uppercase text-muted-foreground">Ticket</dt><dd className="font-bold">{String(b.ticketNumber ?? "—")}</dd></div>
          <div><dt className="text-xs uppercase text-muted-foreground">Status</dt><dd className="font-bold">{String(result.status)} · {String(b.paymentStatus ?? "")}</dd></div>
          <div><dt className="text-xs uppercase text-muted-foreground">Passenger</dt><dd className="font-bold">{String((b.passenger as Record<string, unknown>)?.name ?? "—")}</dd></div>
          <div><dt className="text-xs uppercase text-muted-foreground">Seats</dt><dd className="font-bold">{Array.isArray(b.seats) ? b.seats.join(", ") : "—"}</dd></div>
        </dl> : <p className="mt-3 text-sm">{result.message || "No matching valid ticket found."}</p>}
      </section>}
      <p className="mt-8 text-center text-xs text-muted-foreground">Need a ticket? <Link href="/search" className="font-bold text-emerald-300 underline">Search trips</Link></p>
    </main>
  );
}
