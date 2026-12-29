"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";

export type TicketData = {
  reference: string; ticketNumber: string; seats: string[]; amount: number;
  status: string; paymentStatus: string; paymentMethod: string; passenger: { name: string; phone: string };
  tripId?: { departureAt: string; arrivalAt: string; fare: number; busId?: { name: string; registrationNumber: string }; routeId?: { name: string; startPoint?: { name: string }; endPoint?: { name: string } } };
};

export default function TicketView({ ticket, verificationCode }: { ticket: TicketData; verificationCode?: string }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const code = verificationCode ? `&code=${encodeURIComponent(verificationCode)}` : "";
    QRCode.toDataURL(`${origin}/api/tickets/verify?ticket=${encodeURIComponent(ticket.ticketNumber)}${code}`, { width: 200, margin: 1 }).then(setQr).catch(() => undefined);
  }, [ticket.ticketNumber, verificationCode]);

  return (
    <article className="rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/10 via-white/[0.05] to-rose-500/10 p-6 backdrop-blur-2xl print:border-black print:bg-white print:text-black">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 print:border-black/20">
        <div>
          <p className="text-xs font-bold tracking-[3px] text-emerald-300 print:text-black">BUS JATRA · BANGLADESH</p>
          <h2 className="mt-1 text-2xl font-black">Digital Bus Ticket</h2>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-xs font-bold uppercase text-emerald-200 print:text-black">{ticket.status} · {ticket.paymentStatus}</span>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_200px]">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Ticket No.</dt><dd className="font-bold">{ticket.ticketNumber}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Booking Ref</dt><dd className="font-bold">{ticket.reference}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Passenger</dt><dd className="font-bold">{ticket.passenger.name}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Phone</dt><dd className="font-bold">{ticket.passenger.phone}</dd></div>
          <div className="col-span-2"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Route</dt><dd className="font-bold">{ticket.tripId?.routeId?.name ?? "—"}: {ticket.tripId?.routeId?.startPoint?.name ?? "—"} → {ticket.tripId?.routeId?.endPoint?.name ?? "—"}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Departure</dt><dd className="font-bold">{ticket.tripId?.departureAt ? new Date(ticket.tripId.departureAt).toLocaleString() : "—"}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Bus</dt><dd className="font-bold">{ticket.tripId?.busId?.name ?? "—"} ({ticket.tripId?.busId?.registrationNumber ?? "—"})</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Seats</dt><dd className="font-bold">{ticket.seats.join(", ")}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Fare · Method</dt><dd className="font-bold">৳{ticket.amount} · {ticket.paymentMethod.toUpperCase()}</dd></div>
        </dl>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] p-3 print:border-black/20 print:bg-white">
          {qr && <Image src={qr} alt="Ticket verification QR code" width={160} height={160} unoptimized />}
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Scan to verify ticket authenticity</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <button onClick={() => window.print()} className="rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 px-5 py-2.5 text-sm font-bold text-white">Print / Save PDF</button>
      </div>
    </article>
  );
}
