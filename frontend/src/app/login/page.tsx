"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BusFront, Lock, Mail } from "lucide-react";
import { signIn } from "@/lib/auth-client";

export default function PassengerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
        callbackURL: "/my-bookings",
      });
      if (result.error) {
        setError(result.error.message || "Unable to sign in.");
        return;
      }
      router.push("/my-bookings");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-16">
      <section className="w-full max-w-md rounded-[28px] border border-white/15 bg-white/[0.07] p-8 shadow-2xl backdrop-blur-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-rose-500">
            <BusFront />
          </div>
          <h1 className="mt-5 text-3xl font-black">Welcome back</h1>
          <p className="mt-2 text-sm text-gray-400">Sign in to manage your BUS JATRA journeys.</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-gray-200">
            Email
            <span className="relative mt-2 block">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300" size={18} />
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-white/15 bg-black/20 py-3.5 pl-11 pr-4 text-white outline-none focus:border-emerald-400" />
            </span>
          </label>
          <label className="block text-sm font-semibold text-gray-200">
            Password
            <span className="relative mt-2 block">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-300" size={18} />
              <input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-white/15 bg-black/20 py-3.5 pl-11 pr-4 text-white outline-none focus:border-rose-400" />
            </span>
          </label>
          {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 py-3.5 font-bold disabled:opacity-60">
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-400">
          New to BUS JATRA? <Link className="font-bold text-emerald-300 hover:text-rose-300" href="/signup">Create a passenger account</Link>
        </p>
      </section>
    </main>
  );
}
