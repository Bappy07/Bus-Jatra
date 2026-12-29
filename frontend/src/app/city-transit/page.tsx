
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BusFront,
  Search,
  MapPin,
  Route,
  Clock,
  ArrowUpRight,
  MapPinned,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Filter,
  X,
  LocateFixed,
} from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";

type Stoppage = {
  _id: string;
  name: string;
  nameBn?: string;
  area?: string;
  source?: "osm" | "manual" | "operator";
  verificationStatus?: "pending" | "verified" | "rejected";
  isActive?: boolean;
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
};

type RouteStop = {
  stoppageId?: Stoppage | string;
  sequence?: number;
};

type TransitRoute = {
  _id: string;
  name: string;
  routeCode: string;
  startPoint?: Stoppage | string;
  endPoint?: Stoppage | string;
  stoppages?: RouteStop[];
  totalDistanceKm?: number;
  estimatedDurationMinutes?: number;
  verificationStatus?: "pending" | "verified" | "rejected";
};

type ApiResponse<T> = {
  success: boolean;
  count?: number;
  data?: T[];
  message?: string;
};

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .toLocaleLowerCase()
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

function getPointId(point?: Stoppage | string): string {
  if (!point) return "";
  if (typeof point === "string") return point;
  return point._id || "";
}

function StatusBadge({
  status,
  isBn,
}: {
  status?: string;
  isBn: boolean;
}) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
        <CheckCircle2 size={12} />
        {isBn ? "যাচাইকৃত" : "Verified"}
      </span>
    );
  }

  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/20 bg-rose-400/10 px-2.5 py-1 text-[11px] font-bold text-rose-300">
        <ShieldAlert size={12} />
        {isBn ? "বাতিল" : "Rejected"}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-300">
      <AlertCircle size={12} />
      {isBn ? "যাচাইয়ের অপেক্ষায়" : "Pending Review"}
    </span>
  );
}

export default function CityTransitPage() {
  const { lang } = useLanguage();
  const isBn = lang === "bn";

  const t = {
    eyebrow: isBn ? "বাংলাদেশের গণপরিবহন" : "BANGLADESH PUBLIC TRANSPORT",
    title: isBn ? "সিটি ট্রানজিট" : "City Transit",
    dashboard: isBn ? "ড্যাশবোর্ড" : "Dashboard",
    subtitle: isBn
      ? "BUS JATRA ডেটাবেজ থেকে শহরের বাস রুট এবং স্টপেজ সম্পর্কে জানুন।"
      : "Explore city bus routes and stoppages using information loaded from the BUS JATRA database.",
    selectedCity: isBn ? "নির্বাচিত শহর" : "Selected City",
    cityName: isBn ? "ঢাকা, বাংলাদেশ" : "Dhaka, Bangladesh",
    activeRoutes: isBn ? "সক্রিয় রুট" : "Active Routes",
    activeStoppages: isBn ? "সক্রিয় স্টপেজ" : "Active Stoppages",
    verifiedStops: isBn ? "যাচাইকৃত স্টপেজ" : "Verified Stops",
    pendingStops: isBn ? "যাচাই বাকি" : "Pending Review",
    searchTitle: isBn ? "সিটি ট্রানজিট খুঁজুন" : "Search City Transit",
    searchDescription: isBn
      ? "রুট, রুট কোড, স্টপেজ অথবা এলাকার নাম দিয়ে খুঁজুন।"
      : "Search routes, route codes, stoppage names or areas.",
    searchPlaceholder: isBn
      ? "মতিঝিল, মিরপুর অথবা রুট কোড লিখুন..."
      : "Motijheel, Mirpur or route code...",
    allAreas: isBn ? "সকল এলাকা" : "All Areas",
    refresh: isBn ? "রিফ্রেশ" : "Refresh",
    loading: isBn ? "লোড হচ্ছে..." : "Loading...",
    clear: isBn ? "মুছুন" : "Clear",
    clearFilters: isBn ? "সব ফিল্টার মুছুন" : "Clear All Filters",
    filterDescription: isBn
      ? "সার্চ এবং এলাকা ফিল্টার ব্যবহার করে ফলাফল খুঁজুন।"
      : "Search and area filters update results instantly.",
    routeDirectory: isBn ? "রুট তালিকা" : "ROUTE DIRECTORY",
    availableRoutes: isBn ? "উপলব্ধ বাস রুট" : "Available Bus Routes",
    routesFound: isBn ? "টি রুট পাওয়া গেছে" : "Routes Found",
    noRoutes: isBn ? "এখনো কোনো সক্রিয় রুট নেই" : "No Active Routes Yet",
    noMatchingRoutes: isBn
      ? "কোনো মিলযুক্ত রুট পাওয়া যায়নি"
      : "No Matching Routes",
    noRoutesDescription: isBn
      ? "অন্য নাম দিয়ে সার্চ করুন অথবা অন্য এলাকা নির্বাচন করুন।"
      : "Try another search or select a different area.",
    startingPoint: isBn ? "শুরুর স্থান" : "Starting Point",
    destination: isBn ? "গন্তব্য" : "Destination",
    routeCode: isBn ? "রুট কোড" : "Route Code",
    routeInfo: isBn ? "রুটের তথ্য" : "Route Information",
    locationDirectory: isBn ? "স্টপেজ তালিকা" : "LOCATION DIRECTORY",
    busStoppages: isBn ? "শহরের বাস স্টপেজ" : "City Bus Stoppages",
    stoppageDescription: isBn
      ? "MongoDB ডেটাবেজ থেকে সংগৃহীত স্টপেজের তালিকা।"
      : "Stops are loaded from your MongoDB-backed API.",
    stopsFound: isBn ? "টি স্টপেজ" : "Stops",
    noStoppages: isBn
      ? "কোনো সক্রিয় স্টপেজ পাওয়া যায়নি"
      : "No active stoppages available.",
    noMatchingStoppages: isBn
      ? "আপনার সার্চের সঙ্গে কোনো স্টপেজ মেলেনি।"
      : "No stoppages match your search or selected area.",
    noAreaData: isBn
      ? "বর্তমান স্টপেজের তথ্যের মধ্যে কোনো এলাকার নাম নেই। এলাকা ফিল্টার চালু করতে স্টপেজে Area তথ্য যোগ করুন।"
      : "No area information is available in the current stoppage records. Add an area value to enable area filtering.",
    area: isBn ? "এলাকা" : "Area",
    dataNotice: isBn ? "তথ্য যাচাই সংক্রান্ত বিজ্ঞপ্তি" : "Data Verification Notice",
    dataNoticeDescription: isBn
      ? "Pending Review হিসেবে চিহ্নিত স্টপেজগুলো এখনো যাচাই করা হয়নি। বাস্তব অবস্থান নিশ্চিত না করে এগুলোকে অফিসিয়াল গণপরিবহন স্টপেজ হিসেবে উপস্থাপন করবেন না।"
      : "Stoppages marked Pending Review are stored in the database but have not yet been approved as verified public transport locations. Confirm their real-world locations before presenting them as official information.",
    apiErrorTitle: isBn
      ? "ট্রানজিটের তথ্য লোড করা যায়নি"
      : "Transit Data Could Not Be Loaded",
    apiErrorDescription: isBn
      ? "Next.js সার্ভার এবং MongoDB সংযোগ পরীক্ষা করুন।"
      : "Make sure the Next.js server and MongoDB connection are available.",
    tryAgain: isBn ? "আবার চেষ্টা করুন" : "Try Again",
    notSpecified: isBn ? "উল্লেখ করা হয়নি" : "Not Specified",
    locationDetails: isBn ? "স্টপেজের বিস্তারিত" : "Stoppage Details",
    cityBusStop: isBn ? "বাস স্টপেজ" : "City Bus Stop",
    km: isBn ? "কিমি" : "km",
    minutes: isBn ? "মিনিট" : "min",
  };

  const [routes, setRoutes] = useState<TransitRoute[]>([]);
  const [stoppages, setStoppages] = useState<Stoppage[]>([]);
  const [search, setSearch] = useState("");
  const [selectedArea, setSelectedArea] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function getPointName(point?: Stoppage | string) {
    if (!point) return t.notSpecified;

    if (typeof point === "string") {
      const matchedStop = stoppages.find((stop) => stop._id === point);

      if (matchedStop) {
        return isBn
          ? matchedStop.nameBn || matchedStop.name
          : matchedStop.name;
      }

      return t.locationDetails;
    }

    return isBn
      ? point.nameBn || point.name || t.notSpecified
      : point.name || t.notSpecified;
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [routesResponse, stoppagesResponse] = await Promise.all([
        fetch("/api/v1/city/routes", {
          method: "GET",
          cache: "no-store",
        }),
        fetch("/api/v1/city/stoppages", {
          method: "GET",
          cache: "no-store",
        }),
      ]);

      if (!routesResponse.ok || !stoppagesResponse.ok) {
        throw new Error(
          `API Error: Routes ${routesResponse.status}, Stoppages ${stoppagesResponse.status}`
        );
      }

      const routesResult =
        (await routesResponse.json()) as ApiResponse<TransitRoute>;

      const stoppagesResult =
        (await stoppagesResponse.json()) as ApiResponse<Stoppage>;

      if (
        routesResult.success === false ||
        stoppagesResult.success === false
      ) {
        throw new Error(
          routesResult.message ||
            stoppagesResult.message ||
            "The API returned an unsuccessful response."
        );
      }

      setRoutes(Array.isArray(routesResult.data) ? routesResult.data : []);
      setStoppages(
        Array.isArray(stoppagesResult.data) ? stoppagesResult.data : []
      );
    } catch (err) {
      console.error("City Transit API Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unexpected error while loading transit data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const areaOptions = useMemo(() => {
    const areas = stoppages
      .map((stop) => stop.area?.trim())
      .filter((area): area is string => Boolean(area));

    return Array.from(new Set(areas)).sort((a, b) => a.localeCompare(b));
  }, [stoppages]);

  const query = normalizeText(search);

  const filteredStoppages = useMemo(() => {
    return stoppages.filter((stop) => {
      const searchText = normalizeText(
        `${stop.name} ${stop.nameBn || ""} ${stop.area || ""}`
      );

      const matchesSearch = !query || searchText.includes(query);

      const matchesArea =
        selectedArea === "all" ||
        normalizeText(stop.area) === normalizeText(selectedArea);

      return matchesSearch && matchesArea;
    });
  }, [stoppages, query, selectedArea]);

  const filteredRoutes = useMemo(() => {
    return routes.filter((item) => {
      const routeStopIds = [
        getPointId(item.startPoint),
        getPointId(item.endPoint),
        ...(item.stoppages || []).map((stop) => getPointId(stop.stoppageId)),
      ].filter(Boolean);

      const relatedStops = stoppages.filter((stop) =>
        routeStopIds.includes(stop._id)
      );

      const routeSearchText = [
        item.name,
        item.routeCode,
        typeof item.startPoint === "object" ? item.startPoint?.name : "",
        typeof item.endPoint === "object" ? item.endPoint?.name : "",
        ...relatedStops.map((stop) => stop.name),
        ...relatedStops.map((stop) => stop.nameBn || ""),
        ...relatedStops.map((stop) => stop.area || ""),
      ].join(" ");

      const matchesSearch = !query || normalizeText(routeSearchText).includes(query);

      const matchesArea =
        selectedArea === "all" ||
        relatedStops.some(
          (stop) => normalizeText(stop.area) === normalizeText(selectedArea)
        );

      return matchesSearch && matchesArea;
    });
  }, [routes, stoppages, query, selectedArea]);

  const verifiedStops = stoppages.filter(
    (stop) => stop.verificationStatus === "verified"
  ).length;

  const pendingStops = stoppages.filter(
    (stop) => stop.verificationStatus === "pending"
  ).length;

  function clearFilters() {
    setSearch("");
    setSelectedArea("all");
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#061a13] text-white">
      {/* Ambient Green & Rose Glass Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="absolute -right-40 top-96 h-96 w-96 rounded-full bg-rose-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-green-500/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 py-10 md:py-14">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold tracking-wide text-emerald-300 backdrop-blur-xl">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              {t.eyebrow}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">
              {t.title}{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-green-400 to-rose-400 bg-clip-text text-transparent">
                {t.dashboard}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60 md:text-base">
              {t.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-4 shadow-xl shadow-black/10 backdrop-blur-2xl">
            <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-300">
              <LocateFixed size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                {t.selectedCity}
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {t.cityName}
              </p>
            </div>
          </div>
        </div>

        {/* API ERROR */}
        {error && (
          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-rose-400/20 bg-rose-500/[0.08] p-5 text-rose-200 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 shrink-0" size={20} />
              <div>
                <p className="font-bold">{t.apiErrorTitle}</p>
                <p className="mt-1 text-sm text-rose-200/80">{error}</p>
                <p className="mt-1 text-xs text-white/40">
                  {t.apiErrorDescription}
                </p>
              </div>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-rose-900/20 transition hover:brightness-110 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              {t.tryAgain}
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="group rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/[0.12] to-green-500/[0.04] p-5 shadow-lg shadow-emerald-950/10 backdrop-blur-2xl transition hover:border-emerald-400/40">
            <div className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300 w-fit">
              <Route size={23} />
            </div>
            <h3 className="mt-4 text-3xl font-extrabold text-white">
              {loading ? "—" : routes.length}
            </h3>
            <p className="mt-1 text-sm text-white/55">{t.activeRoutes}</p>
          </div>

          <div className="group rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-lg backdrop-blur-2xl transition hover:border-rose-400/30">
            <div className="rounded-xl bg-rose-400/10 p-2.5 text-rose-300 w-fit">
              <MapPin size={23} />
            </div>
            <h3 className="mt-4 text-3xl font-extrabold text-white">
              {loading ? "—" : stoppages.length}
            </h3>
            <p className="mt-1 text-sm text-white/55">{t.activeStoppages}</p>
          </div>

          <div className="group rounded-2xl border border-emerald-400/15 bg-white/[0.04] p-5 shadow-lg backdrop-blur-2xl transition hover:border-emerald-400/30">
            <div className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300 w-fit">
              <CheckCircle2 size={23} />
            </div>
            <h3 className="mt-4 text-3xl font-extrabold text-white">
              {loading ? "—" : verifiedStops}
            </h3>
            <p className="mt-1 text-sm text-white/55">{t.verifiedStops}</p>
          </div>

          <div className="group rounded-2xl border border-rose-400/15 bg-white/[0.04] p-5 shadow-lg backdrop-blur-2xl transition hover:border-rose-400/30">
            <div className="rounded-xl bg-rose-400/10 p-2.5 text-rose-300 w-fit">
              <AlertCircle size={23} />
            </div>
            <h3 className="mt-4 text-3xl font-extrabold text-white">
              {loading ? "—" : pendingStops}
            </h3>
            <p className="mt-1 text-sm text-white/55">{t.pendingStops}</p>
          </div>
        </div>

        {/* SEARCH & FILTER */}
        <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-black/10 backdrop-blur-2xl md:p-7">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-emerald-300">
              <Search size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-white">{t.searchTitle}</h3>
              <p className="text-xs text-white/45">{t.searchDescription}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-[1fr_260px_auto]">
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-3 transition focus-within:border-emerald-400/40 focus-within:ring-2 focus-within:ring-emerald-400/10">
              <Search size={19} className="shrink-0 text-white/35" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                aria-label={t.searchTitle}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-xs font-bold text-white/50 transition hover:text-rose-300"
                >
                  {t.clear}
                </button>
              )}
            </div>

            <div className="flex items-center rounded-xl border border-white/10 bg-black/20 px-4 transition focus-within:border-emerald-400/40">
              <Filter size={18} className="mr-3 shrink-0 text-emerald-300" />
              <select
                value={selectedArea}
                onChange={(event) => setSelectedArea(event.target.value)}
                className="w-full cursor-pointer bg-transparent py-3 text-sm font-semibold text-white outline-none"
                aria-label={t.allAreas}
              >
                <option value="all" className="bg-[#061a13] text-white">
                  {t.allAreas}
                </option>
                {areaOptions.map((area) => (
                  <option key={area} value={area} className="bg-[#061a13] text-white">
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-green-500 to-rose-500 px-6 py-3 font-bold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              {loading ? t.loading : t.refresh}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-white/35">{t.filterDescription}</p>
            {(search || selectedArea !== "all") && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-400/20"
              >
                <X size={14} />
                {t.clearFilters}
              </button>
            )}
          </div>

          {selectedArea !== "all" && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
              <MapPin size={13} />
              {t.area}: {selectedArea}
            </div>
          )}

          {!loading && areaOptions.length === 0 && (
            <p className="mt-3 text-xs text-amber-300/80">{t.noAreaData}</p>
          )}
        </section>

        {/* ROUTE DIRECTORY */}
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                {t.routeDirectory}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold text-white">
                {t.availableRoutes}
              </h3>
            </div>

            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-bold text-emerald-300">
              {loading ? t.loading : `${filteredRoutes.length} ${t.routesFound}`}
            </span>
          </div>

          {loading ? (
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-52 animate-pulse rounded-3xl border border-white/5 bg-white/[0.04]"
                />
              ))}
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-10 text-center backdrop-blur-xl">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                <BusFront size={32} />
              </div>
              <h4 className="mt-5 text-xl font-extrabold text-white">
                {query || selectedArea !== "all" ? t.noMatchingRoutes : t.noRoutes}
              </h4>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/45">
                {t.noRoutesDescription}
              </p>
            </div>
          ) : (
            <div className="mt-7 grid gap-5 md:grid-cols-2">
              {filteredRoutes.map((item) => (
                <div
                  key={item._id}
                  className="group overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-xl shadow-black/10 backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-emerald-400/25 hover:bg-white/[0.06] hover:shadow-emerald-950/20"
                >
                  <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-green-400 to-rose-400" />

                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/10 p-3 text-emerald-300 transition group-hover:bg-emerald-500 group-hover:text-white">
                          <BusFront size={24} />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-white">{item.name}</h4>
                          <p className="mt-1 text-xs text-white/40">
                            {t.routeCode}: {item.routeCode}
                          </p>
                        </div>
                      </div>

                      <ArrowUpRight
                        size={21}
                        className="text-white/25 transition group-hover:text-emerald-300"
                      />
                    </div>

                    <div className="my-7 rounded-2xl border border-white/5 bg-black/20 p-5">
                      <div className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="h-3 w-3 rounded-full border-[3px] border-emerald-400 bg-[#061a13]" />
                          <div className="h-9 w-px border-l-2 border-dashed border-white/15" />
                          <div className="h-3 w-3 rounded-full bg-rose-400" />
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-7">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
                              {t.startingPoint}
                            </p>
                            <p className="mt-1 text-sm font-bold text-white/90">
                              {getPointName(item.startPoint)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">
                              {t.destination}
                            </p>
                            <p className="mt-1 text-sm font-bold text-white/90">
                              {getPointName(item.endPoint)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                      <div className="flex gap-5">
                        <div className="flex items-center gap-2 text-sm text-white/55">
                          <Route size={17} className="text-emerald-300" />
                          <span className="font-semibold">
                            {item.totalDistanceKm ?? "—"} {t.km}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-white/55">
                          <Clock size={17} className="text-rose-300" />
                          <span className="font-semibold">
                            {item.estimatedDurationMinutes ?? "—"} {t.minutes}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-300">
                        {t.routeInfo}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* STOPPAGE DIRECTORY */}
        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-300">
                {t.locationDirectory}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold text-white">
                {t.busStoppages}
              </h3>
              <p className="mt-2 text-sm text-white/45">
                {t.stoppageDescription}
              </p>
            </div>

            <span className="rounded-full border border-rose-400/20 bg-rose-400/10 px-4 py-2 text-xs font-bold text-rose-300">
              {loading ? t.loading : `${filteredStoppages.length} ${t.stopsFound}`}
            </span>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-2xl border border-white/5 bg-white/[0.04]"
                />
              ))}
            </div>
          ) : filteredStoppages.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center text-sm text-white/50">
              {query || selectedArea !== "all"
                ? t.noMatchingStoppages
                : t.noStoppages}
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStoppages.map((stop) => (
                <div
                  key={stop._id}
                  className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-lg shadow-black/10 backdrop-blur-2xl transition hover:-translate-y-1 hover:border-rose-400/20 hover:bg-white/[0.06]"
                >
                  <div className="rounded-xl border border-rose-400/15 bg-rose-400/10 p-3 text-rose-300 transition group-hover:bg-rose-500 group-hover:text-white">
                    <MapPinned size={23} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-bold text-white">
                      {isBn ? stop.nameBn || stop.name : stop.name}
                    </h4>
                    <p className="mt-1 truncate text-xs text-white/45">
                      {isBn ? stop.name : stop.nameBn || stop.area || t.cityBusStop}
                    </p>
                    {stop.area && (
                      <p className="mt-1 text-xs font-semibold text-emerald-300">
                        {t.area}: {stop.area}
                      </p>
                    )}
                    <div className="mt-2">
                      <StatusBadge status={stop.verificationStatus} isBn={isBn} />
                    </div>
                  </div>

                  <ChevronRight
                    size={19}
                    className="shrink-0 text-white/25 transition group-hover:translate-x-1 group-hover:text-rose-300"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* DATA VERIFICATION NOTICE */}
        <div className="mt-10 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-5 text-sm text-amber-200/90 backdrop-blur-xl">
          <div className="mb-2 flex items-center gap-2 font-bold text-amber-300">
            <ShieldAlert size={17} />
            {t.dataNotice}
          </div>
          <p className="leading-7 text-amber-100/65">
            {t.dataNoticeDescription}
          </p>
        </div>
      </div>
    </main>
  );
}
