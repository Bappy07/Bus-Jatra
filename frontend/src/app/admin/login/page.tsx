
"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import {
  BusFront,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn.email({
        email,
        password,
        callbackURL: "/admin",
      });

      if (result.error) {
        setError(result.error.message || "Login failed.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      await signIn.social({
        provider: "google",
        callbackURL: "/admin",
      });
    } catch {
      setError("Google login failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#061a13] px-5 py-12">

      {/* LIQUID BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-emerald-500/30 blur-[130px]" />
        <div className="absolute -bottom-40 -right-32 h-[500px] w-[500px] rounded-full bg-rose-600/30 blur-[130px]" />
        <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-green-400/10 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 w-full max-w-[440px]">

        {/* BRAND */}
        <div className="mb-8 text-center">
          <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-[26px] border border-white/20 bg-gradient-to-br from-emerald-400/80 to-green-700/80 shadow-[0_0_50px_rgba(16,185,129,0.25)] backdrop-blur-xl">
            <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent" />
            <BusFront className="relative h-10 w-10 text-white" />
          </div>

          <h1 className="text-4xl font-black tracking-tight text-white">
            BUS <span className="text-emerald-400">JATRA</span>
          </h1>

          <p className="mt-2 text-sm font-medium tracking-[3px] text-white/50">
            ADMINISTRATION PORTAL
          </p>
        </div>

        {/* LIQUID GLASS CARD */}
        <div className="relative overflow-hidden rounded-[32px] border border-white/20 bg-white/[0.09] p-7 shadow-[0_25px_80px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:p-9">

          {/* CARD LIGHT EFFECT */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-300/[0.12] via-transparent to-rose-400/[0.12]" />
          <div className="pointer-events-none absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-emerald-300/70 to-rose-400/70" />

          <div className="relative z-10">

            {/* HEADING */}
            <div className="mb-8">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                <ShieldCheck size={14} />
                SECURE ADMIN ACCESS
              </div>

              <h2 className="text-3xl font-extrabold text-white">
                Welcome Back
              </h2>

              <p className="mt-2 text-sm text-white/55">
                Sign in to manage your BUS JATRA platform.
              </p>
            </div>

            {/* LOGIN FORM */}
            <form onSubmit={handleEmailLogin} className="space-y-5">

              {/* EMAIL */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-white/80">
                  Email Address
                </label>

                <div className="group relative">
                  <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-300/70 transition group-focus-within:text-emerald-300" />

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-4 pl-12 pr-4 text-white outline-none backdrop-blur-xl transition placeholder:text-white/30 hover:border-emerald-300/40 focus:border-emerald-400/70 focus:bg-emerald-400/[0.08] focus:ring-4 focus:ring-emerald-400/10"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-white/80">
                  Password
                </label>

                <div className="group relative">
                  <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-rose-300/70 transition group-focus-within:text-rose-300" />

                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl border border-white/15 bg-white/[0.07] py-4 pl-12 pr-12 text-white outline-none backdrop-blur-xl transition placeholder:text-white/30 hover:border-rose-300/40 focus:border-rose-400/70 focus:bg-rose-400/[0.08] focus:ring-4 focus:ring-rose-400/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 transition hover:text-white"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR */}
              {error && (
                <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200 backdrop-blur-xl">
                  {error}
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 via-green-500 to-rose-500 py-4 font-bold text-white shadow-[0_10px_30px_rgba(16,185,129,0.2)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_15px_40px_rgba(244,63,94,0.25)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In to Dashboard"}
                {!loading && (
                  <ArrowRight size={19} className="transition group-hover:translate-x-1" />
                )}
              </button>
            </form>

            {/* DIVIDER */}
            <div className="my-7 flex items-center gap-4">
              <div className="h-px flex-1 bg-white/15" />
              <span className="text-xs font-bold tracking-widest text-white/35">
                OR
              </span>
              <div className="h-px flex-1 bg-white/15" />
            </div>

            {/* GOOGLE LOGIN */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.07] py-4 font-semibold text-white/90 backdrop-blur-xl transition hover:border-rose-300/40 hover:bg-rose-400/[0.08] disabled:opacity-60"
            >
              <svg viewBox="0 0 48 48" className="h-5 w-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.25 5.63c4.22-3.9 6.54-9.63 6.54-17.28Z"/>
                <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-6.17l-7.25-5.63c-2.02 1.35-4.6 2.15-8.65 2.15-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
              </svg>
              Continue with Google
            </button>

            {/* FOOTER */}
            <div className="mt-7 flex items-center justify-center gap-2 text-xs text-white/40">
              <ShieldCheck size={14} className="text-emerald-400" />
              Authorized administrators only.
            </div>
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-white/35">
          © {new Date().getFullYear()} BUS JATRA. All rights reserved.
        </p>
      </div>
    </main>
  );
}
