
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Globe,
  ChevronDown,
  Home,
  BusFront,
  Ticket,
  QrCode,
  ShieldCheck,
  CircleHelp,
  LogIn,
  Sparkles,
  Sun,
  Moon,
  Search,
} from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";

export default function Navbar() {
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const bn = lang === "bn";

  const navigation = [
    { name: bn ? "হোম" : "Home", href: "/", icon: Home },
    { name: bn ? "ট্রিপ খুঁজুন" : "Search & Book", href: "/search", icon: Search },
    { name: bn ? "সিটি ট্রানজিট" : "City Transit", href: "/city-transit", icon: BusFront },
    { name: bn ? "আমার বুকিং" : "My Bookings", href: "/my-bookings", icon: Ticket },
    { name: bn ? "টিকিট যাচাই" : "Verify Ticket", href: "/verify", icon: QrCode },
    { name: bn ? "কাউন্টার" : "Counter", href: "/counter", icon: ShieldCheck },
    { name: bn ? "সাহায্য" : "Help", href: "/help", icon: CircleHelp },
  ];

  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full px-0 pt-0">
      <nav className="relative w-full overflow-hidden border-b border-white/10 bg-[#061a13]/95 shadow-2xl shadow-emerald-950/30 backdrop-blur-2xl">

        {/* FULL WIDTH GLASS BACKGROUND */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-32 -top-28 h-64 w-64 rounded-full bg-emerald-500/10 blur-[100px]" />
          <div className="absolute -right-32 -top-28 h-64 w-64 rounded-full bg-rose-500/10 blur-[100px]" />
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/[0.04] via-transparent to-rose-500/[0.05]" />
        </div>

        {/* NAV CONTENT */}
        <div className="relative mx-auto flex min-h-[82px] w-full max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">

          {/* LOGO */}
          <Link
            href="/"
            onClick={closeMobileMenu}
            className="shrink-0 text-2xl font-black tracking-tight text-white transition hover:opacity-90"
          >
            BUS{" "}
            <span className="bg-gradient-to-r from-emerald-300 via-green-400 to-rose-400 bg-clip-text text-transparent">
              JATRA
            </span>

            <span className="ml-1 block text-[9px] font-semibold tracking-[3px] text-gray-400">
              {bn ? "বাংলাদেশের যাত্রা" : "TRAVEL BANGLADESH"}
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden items-center gap-1 xl:flex">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-1.5 rounded-xl border border-transparent px-3 py-2.5 text-sm font-semibold text-gray-300 transition duration-200 hover:border-emerald-400/15 hover:bg-gradient-to-r hover:from-emerald-500/15 hover:to-rose-500/10 hover:text-emerald-200"
                >
                  <Icon size={16} className="text-emerald-300" />
                  {item.name}
                </Link>
              );
            })}
          </div>

          {/* RIGHT CONTROLS */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">

            {/* LANGUAGE */}
            <button
              onClick={toggleLanguage}
              aria-label="Change language"
              className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-white/[0.04] px-3 py-2.5 text-sm font-bold text-emerald-200 backdrop-blur-xl transition hover:border-emerald-400/40 hover:bg-emerald-500/10"
            >
              <Globe size={16} />
              {lang === "en" ? "EN" : "বাংলা"}
              <ChevronDown size={13} />
            </button>
            <button
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
              className="rounded-full border border-emerald-400/20 bg-white/[0.04] p-2.5 text-emerald-200 transition hover:bg-emerald-500/10"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {/* ADMIN */}
            <Link
              href="/admin"
              className="hidden items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-sm font-bold text-emerald-300 backdrop-blur-xl transition hover:bg-emerald-500/15 lg:flex"
            >
              <ShieldCheck size={17} />
              Admin
            </Link>

            {/* LOGIN */}
            <Link
              href="/login"
              className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-bold text-gray-200 backdrop-blur-xl transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-200 lg:flex"
            >
              <LogIn size={17} />
              {bn ? "লগইন" : "Login"}
            </Link>

            {/* PREMIUM SIGN UP BUTTON */}
            <Link
              href="/signup"
              className="group relative hidden items-center gap-2 overflow-hidden rounded-xl border border-emerald-300/30 bg-gradient-to-r from-emerald-500 via-green-500 to-rose-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-500/20 transition duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-xl hover:shadow-rose-500/20 sm:flex"
            >
              {/* BUTTON SHINE */}
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition duration-700 group-hover:translate-x-full" />

              <span className="relative flex items-center gap-2">
                <Sparkles size={16} className="transition group-hover:rotate-12" />
                {bn ? "নিবন্ধন করুন" : "Get Started"}
                <ArrowIcon />
              </span>
            </Link>

            {/* MOBILE MENU BUTTON */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="rounded-xl border border-white/15 bg-white/[0.06] p-2.5 text-emerald-200 backdrop-blur-xl transition hover:border-rose-400/30 hover:bg-rose-500/10 xl:hidden"
            >
              {mobileOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* MOBILE NAVIGATION */}
        {mobileOpen && (
          <div className="relative border-t border-white/10 bg-[#061a13]/95 px-5 py-5 backdrop-blur-2xl xl:hidden">
            <div className="flex flex-col gap-1">
              {navigation.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className="flex items-center gap-3 rounded-xl border border-transparent px-4 py-3 font-semibold text-gray-300 transition hover:border-emerald-400/15 hover:bg-gradient-to-r hover:from-emerald-500/10 hover:to-rose-500/10 hover:text-emerald-200"
                  >
                    <Icon size={19} className="text-emerald-300" />
                    {item.name}
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              <Link
                href="/admin"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] py-3 text-xs font-bold text-emerald-300"
              >
                <ShieldCheck size={16} /> Admin
              </Link>
              <Link
                href="/login"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] py-3 font-bold text-gray-200 backdrop-blur-xl transition hover:border-rose-400/30 hover:bg-rose-500/10"
              >
                <LogIn size={17} />
                {bn ? "লগইন" : "Login"}
              </Link>

              <Link
                href="/signup"
                onClick={closeMobileMenu}
                className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl border border-emerald-300/25 bg-gradient-to-r from-emerald-500 via-green-500 to-rose-500 py-3 font-extrabold text-white shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
              >
                <Sparkles size={17} />
                {bn ? "নিবন্ধন করুন" : "Get Started"}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}

function ArrowIcon() {
  return (
    <span className="transition-transform duration-300 group-hover:translate-x-1">
      →
    </span>
  );
}
