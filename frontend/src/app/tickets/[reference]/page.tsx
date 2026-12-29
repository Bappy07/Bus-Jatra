"use client";
import { useEffect, useState } from "react";
import TicketView, { type TicketData } from "@/components/TicketView";
import { authClient } from "@/lib/auth-client";

type Detail = TicketData & { verificationCode?: string };

export default function TicketPage({ params }: { params: Promise<{ reference: string }> }) {
  const [reference, setReference] = useState("");
  const [ticket, setTicket] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const { data: session } = authClient.useSession();

  useEffect(() => { params.then((p) => setReference(p.reference.toUpperCase())); }, [params]);
  useEffect(() => {
    if (!reference) return;
    fetch(`/api/bookings?reference=${encodeURIComponent(reference)}`, { cache: "no-store" }).then((r) => r.json()).then((j) => {
      const found = (j.data ?? []).find((b: { reference: string }) => b.reference === reference);
      setTicket(found ?? null);
      if (!found) setError("Ticket not found in your account.");
    }).catch(() => setError("Unable to load ticket"));
  }, [reference, session]);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-black">Ticket {reference}</h1>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {ticket && <div className="mt-6"><TicketView ticket={ticket} verificationCode={ticket.verificationCode} /></div>}
    </main>
  );
}
