"use client";

import { useState } from "react";
import Link from "next/link";
import { BusFront, ShieldCheck, KeyRound } from "lucide-react";

export default function AdminSetupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, setupToken: setupToken || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Admin setup failed");
        return;
      }
      setSuccess(json.message || "Super Admin account created.");
      setName(""); setEmail(""); setPassword(""); setSetupToken("");
    } catch {
      setError("Network error during admin setup.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-lg items-center justify-center px-5 py-12">
      <section className="w-full rounded-[28px] border border-emerald-400/20 bg-white/[0.06] p-7 shadow-2xl backdrop-blur-2xl sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-rose-500 text-white"><BusFront size={28} /></div>
          <h1 className="mt-5 text-3xl font-black">Super Admin Setup</h1>
          <p className="mt-2 text-sm text-muted-foreground">Restricted to emails listed in ADMIN_EMAILS. Public signup cannot create privileged roles.</p>
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        {success && <p className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{success} <Link href="/admin/login" className="font-bold underline">Sign in</Link></p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full name
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Configured admin email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@busjatra.com" className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Password (min 8 characters)
            <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-emerald-400" />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">ADMIN_SETUP_TOKEN
            <span className="relative mt-1.5 block"><KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300" />
              <input type="password" value={setupToken} onChange={(e) => setSetupToken(e.target.value)} placeholder="Required for first-time setup" className="w-full rounded-xl border border-white/15 bg-black/20 py-3 pl-11 pr-4 text-sm outline-none focus:border-emerald-400" />
            </span>
          </label>
          <button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 py-3.5 text-sm font-bold text-white disabled:opacity-50">{loading ? "Creating account..." : "Create Super Admin"}</button>
        </form>
        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> Authorized administrators only</span>
          <Link href="/admin/login" className="font-bold text-emerald-300 hover:underline">Admin login →</Link>
        </div>
      </section>
    </main>
  );
}
