"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleHelp, ShieldCheck, Ticket } from "lucide-react";

type Settings = { supportPhone?: string; supportEmail?: string; cancellationHours?: number; fullRefundHours?: number };

export default function HelpPage() {
  const [settings, setSettings] = useState<Settings>({ cancellationHours: 4, fullRefundHours: 24 });
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.ok ? r.json() : null).then((j) => { if (j?.data) setSettings(j.data); }).catch(() => undefined);
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-5 py-14">
      <div className="text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-rose-500 text-white"><CircleHelp size={30} /></div><h1 className="mt-5 text-4xl font-black">Help &amp; Information</h1><p className="mt-2 text-sm text-muted-foreground">Everything you need to know about booking, cancelling and verifying BUS JATRA tickets.</p></div>

      <section id="faq" className="mt-10 space-y-4">
        <h2 className="text-2xl font-black">Frequently Asked Questions</h2>
        {[
          { q: "How do I book a ticket?", a: "Go to Search & Book, choose origin, destination and date, select an available trip and seats, enter passenger details, then pay online through SSLCommerz. Your ticket is confirmed only after the gateway validates the payment." },
          { q: "How are seats kept safe during booking?", a: "Seats are atomically locked for a short hold window while you book. Expired holds are automatically released, and each seat has a unique per-trip constraint so two passengers can never receive the same seat." },
          { q: "Can I buy a ticket at a counter?", a: "Yes. Counter staff sign in to the Counter Portal, search trips, register walk-in passengers, collect cash and print tickets. Counter staff can only access their own counter's sales." },
          { q: "How do I verify a ticket?", a: "Every ticket includes a QR code and verification code. Scan it or visit the Verify Ticket page to confirm a ticket's authenticity and current status." },
          { q: "What is the cancellation and refund policy?", a: `Passenger cancellations close ${settings.cancellationHours ?? 4} hours before departure. More than ${settings.fullRefundHours ?? 24} hours before departure: full refund. Between ${settings.cancellationHours ?? 4} and ${settings.fullRefundHours ?? 24} hours: 50% refund. Online refunds are recorded for administrative processing; cash refunds are handled at the issuing counter.` },
        ].map((item) => <details key={item.q} className="group rounded-2xl border border-white/15 bg-white/[0.05] p-5"><summary className="cursor-pointer font-bold">{item.q}</summary><p className="mt-3 text-sm leading-6 text-muted-foreground">{item.a}</p></details>)}
      </section>

      <section id="contact" className="mt-12 rounded-2xl border border-emerald-400/20 bg-white/[0.05] p-6">
        <h2 className="text-xl font-bold">Contact Support</h2>
        <p className="mt-2 text-sm text-muted-foreground">For ticket assistance, refunds or counter support, contact the BUS JATRA administration.</p>
        <p className="mt-4 text-sm font-semibold">Phone: {settings.supportPhone || "Configured by Super Admin"} · Email: {settings.supportEmail || "Configured by Super Admin"}</p>
      </section>

      <section id="terms" className="mt-10 rounded-2xl border border-white/15 bg-white/[0.05] p-6">
        <h2 className="text-xl font-bold">Terms &amp; Conditions</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Tickets are valid only for the trip, date and seats shown on the ticket. Arrive at the boarding point before departure. BUS JATRA is not responsible for delays caused by traffic, weather or road conditions. Refunds follow the published cancellation policy and are subject to verification.</p>
      </section>

      <section id="privacy" className="mt-10 rounded-2xl border border-white/15 bg-white/[0.05] p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck size={20} className="text-emerald-300" /> Privacy Policy</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">We store only the account and passenger details needed to issue, verify and support your ticket: name, phone, email and trip records. Payment credentials are never stored on BUS JATRA servers; online payments are processed by SSLCommerz. Admin and counter accounts are strictly role-controlled.</p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3"><Link href="/search" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold text-white"><Ticket size={16} /> Search trips</Link><Link href="/verify" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold">Verify a ticket</Link></div>
    </main>
  );
}
