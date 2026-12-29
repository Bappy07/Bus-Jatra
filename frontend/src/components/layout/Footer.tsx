
"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function Footer() {
  const { lang } = useLanguage();
  const bn = lang === "bn";

  return (
    <footer className="relative mt-10 overflow-hidden border-t border-white/10 bg-[#061a13] text-gray-300">

      {/* LIQUID GLASS BACKGROUND GLOW */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-[100px]" />
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-rose-500/10 blur-[100px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[0.04] via-transparent to-rose-500/[0.05]" />
      </div>

      {/* FOOTER CONTENT */}
      <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">

        {/* BRAND */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            BUS{" "}
            <span className="bg-gradient-to-r from-emerald-300 to-rose-400 bg-clip-text text-transparent">
              JATRA
            </span>
          </h2>

          <div className="mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-emerald-400 to-rose-500" />

          <p className="mt-4 text-sm leading-7 text-gray-400">
            {bn
              ? "বাংলাদেশজুড়ে সহজ, স্মার্ট ও সুবিধাজনক বাস ভ্রমণের নতুন অভিজ্ঞতা।"
              : "A smarter and more convenient bus travel experience across Bangladesh."}
          </p>
        </div>

        {/* EXPLORE */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-2xl">
          <h3 className="mb-5 font-bold text-white">
            {bn ? "এক্সপ্লোর" : "Explore"}
          </h3>

          <div className="flex flex-col gap-3 text-sm">
            <Link href="/" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "হোম" : "Home"}
            </Link>

            <Link href="/city-transit" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "সিটি ট্রানজিট" : "City Transit"}
            </Link>

            <Link href="/search" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "ট্রিপ খুঁজুন" : "Search & Book"}
            </Link>

            <Link href="/verify" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "টিকিট যাচাই" : "Verify Ticket"}
            </Link>

            <Link href="/counter" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "কাউন্টার" : "Ticket Counter"}
            </Link>

            <Link href="/admin" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "অ্যাডমিন" : "Admin Portal"}
            </Link>
          </div>
        </div>

        {/* SUPPORT */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-2xl">
          <h3 className="mb-5 font-bold text-white">
            {bn ? "সহায়তা" : "Support"}
          </h3>

          <div className="flex flex-col gap-3 text-sm">
            <Link href="/help" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "সাহায্য কেন্দ্র" : "Help Center"}
            </Link>

            <Link href="/help#faq" className="transition hover:translate-x-1 hover:text-rose-300">
              FAQ
            </Link>

            <Link href="/help#contact" className="transition hover:translate-x-1 hover:text-rose-300">
              {bn ? "যোগাযোগ" : "Contact Us"}
            </Link>
          </div>
        </div>

        {/* LEGAL */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-2xl">
          <h3 className="mb-5 font-bold text-white">
            {bn ? "আইনি তথ্য" : "Legal"}
          </h3>

          <div className="flex flex-col gap-3 text-sm">
            <Link href="/help#terms" className="transition hover:translate-x-1 hover:text-emerald-300">
              {bn ? "শর্তাবলি" : "Terms & Conditions"}
            </Link>

            <Link href="/help#privacy" className="transition hover:translate-x-1 hover:text-rose-300">
              {bn ? "গোপনীয়তা নীতি" : "Privacy Policy"}
            </Link>
          </div>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="relative border-t border-white/10 bg-black/20 px-4 py-5 text-center text-xs text-gray-500 backdrop-blur-xl">
        © 2026{" "}
        <span className="font-bold text-emerald-300">BUS</span>{" "}
        <span className="font-bold text-rose-400">JATRA</span>{" "}
        Bangladesh.{" "}
        {bn ? "সর্বস্বত্ব সংরক্ষিত।" : "All rights reserved."}
      </div>
    </footer>
  );
}
