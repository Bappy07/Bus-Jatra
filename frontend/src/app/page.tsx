
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BusFront,
  MapPin,
  Route,
  Clock,
  Globe,
  ShieldCheck,
  Navigation,
  Sparkles,
  Search,
} from "lucide-react";

type RouteItem = {
  _id: string;
  name?: string;
  routeCode?: string;
  startPoint?: string | { _id?: string; name?: string; nameBn?: string };
  endPoint?: string | { _id?: string; name?: string; nameBn?: string };
  totalDistanceKm?: number;
  estimatedDurationMinutes?: number;
};

export default function HomePage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRoutes() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/v1/city/routes", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || "Unable to load routes from database."
          );
        }

        let routeData: RouteItem[] = [];

        if (Array.isArray(result.data)) {
          routeData = result.data;
        } else if (Array.isArray(result.data?.routes)) {
          routeData = result.data.routes;
        } else if (Array.isArray(result.routes)) {
          routeData = result.routes;
        } else if (result.data?._id) {
          routeData = [result.data];
        }

        setRoutes(routeData);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error("Home page route fetching error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading routes."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchRoutes();

    return () => controller.abort();
  }, []);

  const getPointName = (
    point?: string | { name?: string; nameBn?: string }
  ) => {
    if (!point) return "Not specified";

    if (typeof point === "string") {
      return "Location information unavailable";
    }

    return point.name || point.nameBn || "Not specified";
  };

  const filteredRoutes = routes.filter((item) => {
    const query = searchQuery.toLowerCase();

    return (
      item.name?.toLowerCase().includes(query) ||
      item.routeCode?.toLowerCase().includes(query) ||
      getPointName(item.startPoint).toLowerCase().includes(query) ||
      getPointName(item.endPoint).toLowerCase().includes(query)
    );
  });

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#061a13] px-4 py-12 text-white sm:px-6 lg:py-20">

      {/* BACKGROUND GLOW */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-[450px] w-[450px] rounded-full bg-emerald-500/10 blur-[140px]" />
        <div className="absolute -right-40 top-60 h-[450px] w-[450px] rounded-full bg-rose-500/10 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[350px] w-[350px] rounded-full bg-green-500/[0.07] blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl">

        {/* HERO SECTION */}
        <section className="relative overflow-hidden rounded-[32px] border border-white/10 bg-white/[0.04] p-7 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-12 lg:p-16">

          {/* HERO DECORATION */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-rose-500/10 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-[100px]" />

          <div className="relative grid items-center gap-12 lg:grid-cols-[1.3fr_0.7fr]">

            {/* HERO TEXT */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-4 py-2 text-sm font-bold text-emerald-300">
                <Sparkles size={16} />
                Smart Travel for Bangladesh
              </div>

              <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-7xl">
                Your Journey.
                <span className="block bg-gradient-to-r from-emerald-300 via-green-400 to-rose-400 bg-clip-text text-transparent">
                  Your Freedom.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
                Discover bus routes, explore city transit and plan your next
                journey across Bangladesh with BUS JATRA.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">

                <Link
                  href="/search"
                  className="group inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 px-6 py-4 font-bold text-white shadow-lg shadow-emerald-500/20 transition hover:-translate-y-1 hover:brightness-110"
                >
                  <Globe size={19} />
                  Search &amp; Book a Trip
                  <ArrowRight size={19} className="transition group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/city-transit"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.05] px-6 py-4 font-bold text-gray-200 backdrop-blur-xl transition hover:-translate-y-1 hover:border-rose-400/30 hover:bg-rose-500/10"
                >
                  <BusFront size={19} className="text-rose-300" />
                  City Transit
                </Link>

              </div>

              {/* LIVE ROUTE COUNTER */}
              <div className="mt-10 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-5 py-4 backdrop-blur-xl">
                <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-300">
                  <Route size={22} />
                </div>

                <div>
                  <p className="text-2xl font-extrabold text-white">
                    {loading ? "..." : routes.length}
                  </p>
                  <p className="text-xs font-medium text-gray-400">
                    {loading ? "Loading routes..." : "Routes in Database"}
                  </p>
                </div>
              </div>
            </div>

            {/* HERO VISUAL */}
            <div className="relative mx-auto w-full max-w-md">

              <div className="absolute -inset-6 rounded-[40px] bg-gradient-to-br from-emerald-500/20 to-rose-500/20 blur-2xl" />

              <div className="relative overflow-hidden rounded-[32px] border border-white/15 bg-[#0b261b]/90 p-6 shadow-2xl backdrop-blur-2xl sm:p-8">

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[3px] text-emerald-300">
                      BUS JATRA
                    </p>
                    <h3 className="mt-2 text-xl font-extrabold">
                      Journey Planner
                    </h3>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-emerald-400/20 to-rose-400/20 p-4">
                    <BusFront size={30} className="text-emerald-300" />
                  </div>
                </div>

                <div className="mt-8 space-y-5">

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-300">
                      <MapPin size={22} />
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Your Starting Point</p>
                      <p className="mt-1 font-bold text-gray-200">Explore Bangladesh</p>
                    </div>
                  </div>

                  <div className="ml-9 flex items-center gap-2">
                    <div className="h-7 border-l-2 border-dashed border-emerald-400/40" />
                    <Navigation size={16} className="text-rose-400" />
                    <span className="text-xs text-gray-500">Your journey begins</span>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="rounded-xl bg-rose-500/15 p-3 text-rose-300">
                      <MapPin size={22} />
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Your Destination</p>
                      <p className="mt-1 font-bold text-gray-200">Your Next Adventure</p>
                    </div>
                  </div>

                </div>

                <div className="mt-6 flex items-center justify-between rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] px-4 py-3">
                  <span className="text-sm font-semibold text-emerald-300">
                    Travel Smarter
                  </span>
                  <ShieldCheck size={19} className="text-emerald-400" />
                </div>

              </div>

              {/* FLOATING BADGE */}
              <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-rose-400/20 bg-[#10251b]/95 px-4 py-3 shadow-xl backdrop-blur-2xl sm:-left-8">
                <div className="rounded-xl bg-rose-500/15 p-2 text-rose-300">
                  <Sparkles size={19} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Explore More</p>
                  <p className="text-xs text-gray-400">Go beyond the ordinary</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ROUTES SECTION */}
        <section className="mt-20">

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[3px] text-emerald-300">
                <Route size={17} />
                City Bus Network
              </div>

              <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                Available Routes
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400">
                Explore available routes, discover destinations and plan your
                next city journey.
              </p>
            </div>

            <Link
              href="/city-transit"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-5 py-3 font-bold text-emerald-300 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300"
            >
              View City Transit
              <ArrowRight size={18} />
            </Link>
          </div>

          {/* SEARCH ROUTES */}
          {!loading && !error && routes.length > 0 && (
            <div className="mt-8 flex max-w-lg items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-xl focus-within:border-emerald-400/30">
              <Search size={19} className="shrink-0 text-emerald-300" />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search routes, route codes or locations..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
              />
            </div>
          )}

          {/* LOADING */}
          {loading && (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-3xl border border-white/10 bg-white/[0.04]"
                />
              ))}
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="mt-8 rounded-3xl border border-rose-400/20 bg-rose-500/[0.06] p-8 text-center backdrop-blur-2xl">
              <BusFront className="mx-auto text-rose-400" size={42} />

              <h3 className="mt-4 text-xl font-bold text-rose-300">
                Unable to Load Routes
              </h3>

              <p className="mt-2 text-sm text-gray-400">
                {error}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 font-semibold text-white transition hover:brightness-110"
              >
                Try Again
              </button>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !error && routes.length === 0 && (
            <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur-2xl">
              <BusFront className="mx-auto text-emerald-300" size={42} />

              <h3 className="mt-4 text-xl font-bold text-white">
                No Active Routes Found
              </h3>

              <p className="mt-2 text-gray-400">
                No route records were returned by the API.
                Please check your route database.
              </p>

              <Link
                href="/city-transit"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 px-5 py-3 font-bold text-white"
              >
                Explore City Transit
                <ArrowRight size={18} />
              </Link>
            </div>
          )}

          {/* NO SEARCH RESULTS */}
          {!loading && !error && routes.length > 0 && filteredRoutes.length === 0 && (
            <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center">
              <Search className="mx-auto text-gray-500" size={38} />

              <h3 className="mt-4 text-xl font-bold text-white">
                No Matching Routes
              </h3>

              <p className="mt-2 text-gray-400">
                Try searching with another route name or location.
              </p>
            </div>
          )}

          {/* ROUTE CARDS */}
          {!loading && !error && filteredRoutes.length > 0 && (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">

              {filteredRoutes.map((item) => (
                <Link
                  key={item._id}
                  href={`/city-transit/routes/${item._id}`}
                  className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-7 shadow-lg shadow-black/10 backdrop-blur-2xl transition duration-300 hover:-translate-y-2 hover:border-emerald-400/25 hover:bg-white/[0.06] hover:shadow-emerald-950/30"
                >

                  {/* CARD GLOW */}
                  <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-rose-500/[0.07] blur-3xl transition group-hover:bg-rose-500/15" />

                  <div className="relative flex items-center justify-between">
                    <div className="rounded-2xl border border-emerald-400/15 bg-gradient-to-br from-emerald-500/15 to-green-500/10 p-3 text-emerald-300">
                      <BusFront size={25} />
                    </div>

                    <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-1 text-xs font-bold text-emerald-300">
                      Active
                    </span>
                  </div>

                  <h3 className="relative mt-6 text-xl font-extrabold text-white">
                    {item.name || "Unnamed Route"}
                  </h3>

                  <p className="relative mt-1 text-sm text-gray-500">
                    {item.routeCode || "Route code unavailable"}
                  </p>

                  <div className="relative mt-6 space-y-4">

                    <div className="flex items-center gap-3">
                      <MapPin className="shrink-0 text-emerald-300" size={19} />

                      <span className="text-sm text-gray-300">
                        {getPointName(item.startPoint)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <MapPin className="shrink-0 text-rose-400" size={19} />

                      <span className="text-sm text-gray-300">
                        {getPointName(item.endPoint)}
                      </span>
                    </div>

                  </div>

                  <div className="relative mt-6 flex flex-wrap gap-5 border-t border-white/10 pt-5 text-sm text-gray-400">

                    <span className="flex items-center gap-2">
                      <Route size={16} className="text-emerald-300" />
                      {item.totalDistanceKm ?? "N/A"} km
                    </span>

                    <span className="flex items-center gap-2">
                      <Clock size={16} className="text-rose-300" />
                      {item.estimatedDurationMinutes ?? "N/A"} min
                    </span>

                  </div>

                  <div className="relative mt-6 flex items-center justify-between font-bold text-emerald-300 transition group-hover:text-rose-300">
                    <span>View Route Details</span>

                    <ArrowRight
                      size={19}
                      className="transition group-hover:translate-x-2"
                    />
                  </div>

                </Link>
              ))}

            </div>
          )}

        </section>

        {/* BOTTOM CTA */}
        <section className="relative mt-20 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-emerald-500/[0.08] via-white/[0.03] to-rose-500/[0.08] p-8 backdrop-blur-2xl sm:p-12">

          <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-rose-500/10 blur-[100px]" />

          <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-[3px] text-rose-300">
                Your Next Journey Starts Here
              </p>

              <h2 className="mt-3 text-3xl font-black text-white sm:text-4xl">
                Ready to Explore Bangladesh?
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-gray-400">
                Find your route, discover your destination and travel with BUS JATRA.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/search"
                className="group inline-flex shrink-0 items-center gap-3 rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-4 font-bold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-1 hover:brightness-110"
              >
                Book Your Ticket
                <ArrowRight size={19} className="transition group-hover:translate-x-1" />
              </Link>
              <Link href="/counter" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-4 font-bold transition hover:border-emerald-400/30">Counter Portal</Link>
              <Link href="/verify" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-4 font-bold transition hover:border-rose-400/30">Verify Ticket</Link>
            </div>
          </div>

        </section>

      </div>
    </main>
  );
}
