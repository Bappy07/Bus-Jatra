"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Route } from "lucide-react";

type RouteDetail = {
  _id: string; name: string; routeCode: string; operator?: string; totalDistanceKm: number;
  estimatedDurationMinutes?: number;
  startPoint?: { name?: string; nameBn?: string };
  endPoint?: { name?: string; nameBn?: string };
  stoppages?: { sequence: number; estimatedFare?: number; stoppageId?: { name?: string; nameBn?: string } }[];
};

export default function RouteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("");
  const [route, setRoute] = useState<RouteDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { params.then((p) => setId(p.id)); }, [params]);
  useEffect(() => {
    if (!id) return;
    fetch(`/api/v1/city/routes/${id}`).then((r) => r.json()).then((j) => {
      setRoute(j.success ? j.data ?? null : null);
      if (!j.success) setError(j.message || "Route not found.");
    }).catch(() => setError("Unable to load route details."));
  }, [id]);

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 hover:underline"><ArrowLeft size={15} /> Back to routes</Link>
      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {route && <>
        <div className="mt-6 rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/10 via-white/[0.05] to-rose-500/10 p-7 backdrop-blur-2xl">
          <p className="text-xs font-bold uppercase tracking-[3px] text-emerald-300">{route.routeCode}</p>
          <h1 className="mt-2 text-3xl font-black">{route.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{route.operator || "BUS JATRA"} · {route.totalDistanceKm} km · {route.estimatedDurationMinutes ?? "—"} min</p>
          <Link href={`/search?routeId=${route._id}`} className="mt-5 inline-block rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold text-white">Find trips on this route</Link>
        </div>
        <section className="mt-8 rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-xl">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Route size={19} className="text-emerald-300" /> Stoppages ({(route.stoppages ?? []).length})</h2>
          <ol className="mt-5 space-y-3">
            {(route.stoppages ?? []).sort((a, b) => a.sequence - b.sequence).map((s, i) => (
              <li key={i} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 text-sm last:border-0">
                <span className="flex items-center gap-3"><MapPin size={16} className="text-rose-300" /><span className="font-semibold">{String(s.stoppageId?.name ?? s.stoppageId?.nameBn ?? "Stoppage")}</span></span>
                <span className="text-xs text-muted-foreground">{s.estimatedFare !== undefined ? `৳${s.estimatedFare}` : `Stop #${s.sequence}`}</span>
              </li>
            ))}
            {!route.stoppages?.length && <li className="text-sm text-muted-foreground">No stoppage list available for this route.</li>}
          </ol>
        </section>
      </>}
    </main>
  );
}
