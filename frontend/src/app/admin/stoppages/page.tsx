
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  MapPin,
  Search,
  RefreshCw,
  ShieldCheck,
  Clock,
  XCircle,
  CheckCircle2,
  AlertCircle,
  LocateFixed,
  Route,
  ArrowRight,
  CircleHelp,
} from "lucide-react";

interface Stoppage {
  _id: string;
  name: string;
  nameBn?: string;
  area?: string;
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
  source?: string;
  verificationStatus?: "pending" | "verified" | "rejected";
  isActive?: boolean;
  createdAt?: string;
}

type FilterType = "all" | "pending" | "verified" | "rejected";
type PreviewFilter = "all" | "matched" | "missing" | "ambiguous";

interface MatchedStoppage {
  id: string;
  name: string;
  nameBn?: string;
  area?: string;
  coordinates?: number[];
  verificationStatus?: string;
}

interface PossibleMatch {
  id: string;
  name: string;
  area?: string;
  coordinates?: number[];
}

interface RoutePreviewStop {
  sequence: number;
  name: string;
  distanceFromStartKm: number;
  estimatedFare: number;
  matchStatus: "matched" | "missing" | "ambiguous";
  matchedStoppage?: MatchedStoppage | null;
  possibleMatches?: PossibleMatch[];
}

interface RoutePreview {
  success: boolean;
  route: {
    name: string;
    routeCode: string;
    operator: string;
    start: string;
    destination: string;
    totalDistanceKm: number;
    estimatedFare: number;
    totalStoppages: number;
  };
  summary: {
    total: number;
    matched: number;
    missing: number;
    ambiguous: number;
  };
  data: RoutePreviewStop[];
  note: string;
}

export default function StoppageManagementPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [stoppages, setStoppages] = useState<Stoppage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [updatingId, setUpdatingId] = useState("");

  // Route preview states
  const [preview, setPreview] = useState<RoutePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [previewFilter, setPreviewFilter] =
    useState<PreviewFilter>("all");

  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/admin/login");
    }
  }, [isPending, session, router]);

  async function loadStoppages() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/v1/city/stoppages?includePending=true");

      if (!response.ok) {
        throw new Error("Failed to fetch stoppages");
      }

      const result = await response.json();

      setStoppages(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error(err);
      setError("Could not load stoppages. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function updateVerification(
    id: string,
    verificationStatus: "verified" | "rejected"
  ) {
    setUpdatingId(id);
    setError("");
    try {
      const response = await fetch(`/api/v1/city/stoppages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus }),
      });
      const result = await response.json();
      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to update verification status.");
      }
      setStoppages((current) =>
        current.map((item) =>
          item._id === id ? { ...item, verificationStatus } : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update stoppage.");
    } finally {
      setUpdatingId("");
    }
  }

  async function loadRoutePreview() {
    setPreviewLoading(true);
    setPreviewError("");

    try {
      const response = await fetch(
        "/api/v1/city/routes?action=moumita-preview",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load route preview");
      }

      setPreview(result);
    } catch (err) {
      console.error(err);
      setPreviewError(
        err instanceof Error
          ? err.message
          : "Could not load route preview."
      );
    } finally {
      setPreviewLoading(false);
    }
  }

  useEffect(() => {
    if (session) {
      loadStoppages();
    }
  }, [session]);

  const filteredStoppages = useMemo(() => {
    return stoppages.filter((stop) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        stop.name.toLowerCase().includes(searchText) ||
        (stop.nameBn ?? "").toLowerCase().includes(searchText) ||
        (stop.area ?? "").toLowerCase().includes(searchText);

      const status = stop.verificationStatus ?? "pending";
      const matchesFilter = filter === "all" || status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [stoppages, search, filter]);

  const pendingCount = stoppages.filter(
    (stop) => stop.verificationStatus === "pending"
  ).length;

  const verifiedCount = stoppages.filter(
    (stop) => stop.verificationStatus === "verified"
  ).length;

  const rejectedCount = stoppages.filter(
    (stop) => stop.verificationStatus === "rejected"
  ).length;

  const filteredPreview = useMemo(() => {
    if (!preview) return [];

    return preview.data.filter((stop) => {
      return (
        previewFilter === "all" ||
        stop.matchStatus === previewFilter
      );
    });
  }, [preview, previewFilter]);

  if (isPending || !session) {
    return (
      <main className="min-h-screen bg-[#061a13] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-emerald-400/20 border-t-emerald-400" />
          Loading Stoppage Management...
        </div>
      </main>
    );
  }

  function StatusBadge({ status }: { status?: string }) {
    if (status === "verified") {
      return (
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 size={14} />
          Verified
        </span>
      );
    }

    if (status === "rejected") {
      return (
        <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300">
          <XCircle size={14} />
          Rejected
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
        <Clock size={14} />
        Pending
      </span>
    );
  }

  function MatchBadge({ status }: { status: string }) {
    if (status === "matched") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 size={13} />
          Matched
        </span>
      );
    }

    if (status === "ambiguous") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
          <CircleHelp size={13} />
          Ambiguous
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300">
        <XCircle size={13} />
        Missing
      </span>
    );
  }

  const filterOptions: {
    value: FilterType;
    label: string;
    count: number;
  }[] = [
    { value: "all", label: "All Stops", count: stoppages.length },
    { value: "pending", label: "Pending", count: pendingCount },
    { value: "verified", label: "Verified", count: verifiedCount },
    { value: "rejected", label: "Rejected", count: rejectedCount },
  ];

  const previewFilterOptions: {
    value: PreviewFilter;
    label: string;
    count: number;
  }[] = [
    {
      value: "all",
      label: "All Stops",
      count: preview?.summary.total ?? 0,
    },
    {
      value: "matched",
      label: "Matched",
      count: preview?.summary.matched ?? 0,
    },
    {
      value: "missing",
      label: "Missing",
      count: preview?.summary.missing ?? 0,
    },
    {
      value: "ambiguous",
      label: "Ambiguous",
      count: preview?.summary.ambiguous ?? 0,
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#061a13] text-white">
      {/* Liquid Glass Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-[120px]" />
        <div className="absolute -right-32 top-40 h-96 w-96 rounded-full bg-rose-500/15 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-green-500/10 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-10 md:px-8">
        {/* Page Heading */}
        <section className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <MapPin size={14} />
              Location Management
            </div>

            <h2 className="text-3xl font-black sm:text-4xl">
              Stoppage{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-green-400 to-rose-400 bg-clip-text text-transparent">
                Verification
              </span>
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-400">
              Review registered bus stops and check their verification status.
            </p>
          </div>

          <button
            onClick={loadStoppages}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/15 bg-white/[0.07] px-5 py-3 text-sm font-semibold backdrop-blur-xl transition hover:border-emerald-400/40 hover:bg-emerald-500/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh List
          </button>
        </section>

        {/* Statistics */}
        <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Stoppages",
              value: stoppages.length,
              icon: MapPin,
              color: "text-emerald-300",
              glow: "from-emerald-500/20 to-green-500/5",
            },
            {
              label: "Pending Review",
              value: pendingCount,
              icon: Clock,
              color: "text-amber-300",
              glow: "from-rose-500/20 to-red-500/5",
            },
            {
              label: "Verified Stops",
              value: verifiedCount,
              icon: ShieldCheck,
              color: "text-green-300",
              glow: "from-green-500/20 to-emerald-500/5",
            },
            {
              label: "Rejected Stops",
              value: rejectedCount,
              icon: XCircle,
              color: "text-rose-300",
              glow: "from-red-500/20 to-rose-500/5",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className={`rounded-2xl border border-white/15 bg-gradient-to-br ${item.glow} bg-white/[0.06] p-5 backdrop-blur-2xl transition hover:-translate-y-1 hover:border-emerald-300/30`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-300">{item.label}</p>
                  <Icon size={21} className={item.color} />
                </div>

                <p className="mt-5 text-3xl font-black">
                  {loading ? "—" : item.value}
                </p>
              </div>
            );
          })}
        </section>

        {/* Generic Route Preview */}
        <section className="mb-9 overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/[0.10] via-white/[0.04] to-rose-500/[0.10] shadow-2xl shadow-emerald-950/20 backdrop-blur-2xl">
          <div className="border-b border-white/10 p-6 md:p-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <Route size={14} />
                  Route Import Preview
                </div>

                <h3 className="text-2xl font-black sm:text-3xl">
                  Route{" "}
                  <span className="bg-gradient-to-r from-emerald-300 to-rose-300 bg-clip-text text-transparent">
                    Preview
                  </span>
                </h3>

                <p className="mt-3 max-w-lg text-sm leading-6 text-gray-400">
                  Review route stoppages and compare them with existing
                  database records before importing.
                </p>
              </div>

              <button
                onClick={loadRoutePreview}
                disabled={previewLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300/30 bg-gradient-to-r from-emerald-500/20 to-rose-500/20 px-5 py-3 text-sm font-bold text-emerald-100 shadow-lg shadow-emerald-950/20 transition hover:border-emerald-300/50 hover:from-emerald-500/30 hover:to-rose-500/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={previewLoading ? "animate-spin" : ""}
                />
                {previewLoading
                  ? "Generating Preview..."
                  : preview
                    ? "Refresh Preview"
                    : "Preview Route"}
              </button>
            </div>
          </div>

          <div className="p-6 md:p-8">
            {previewError && (
              <div className="mb-5 flex gap-3 rounded-xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-200">
                <AlertCircle size={19} className="shrink-0" />
                {previewError}
              </div>
            )}

            {!preview && !previewLoading && !previewError && (
              <div className="rounded-2xl border border-dashed border-white/15 bg-black/10 px-5 py-12 text-center">
                <Route size={35} className="mx-auto mb-4 text-emerald-300" />

                <h4 className="text-lg font-bold">
                  Preview Route Before Import
                </h4>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400">
                  Compare route stoppages with your existing database
                  to identify matched, missing and ambiguous locations.
                </p>

                <p className="mt-4 text-xs text-gray-500">
                  This action only reads database records. It does not create
                  or modify any data.
                </p>
              </div>
            )}

            {previewLoading && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
                <RefreshCw
                  size={30}
                  className="mx-auto mb-4 animate-spin text-emerald-400"
                />
                <p className="text-sm text-gray-400">
                  Comparing route stoppages with your database...
                </p>
              </div>
            )}

            {preview && !previewLoading && (
              <>
                {/* Route Summary */}
                <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    {
                      label: "Total Stops",
                      value: preview.summary.total,
                      color: "text-white",
                      border: "border-white/10",
                    },
                    {
                      label: "Matched",
                      value: preview.summary.matched,
                      color: "text-emerald-300",
                      border: "border-emerald-400/20",
                    },
                    {
                      label: "Missing",
                      value: preview.summary.missing,
                      color: "text-rose-300",
                      border: "border-rose-400/20",
                    },
                    {
                      label: "Ambiguous",
                      value: preview.summary.ambiguous,
                      color: "text-amber-300",
                      border: "border-amber-400/20",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-2xl border ${item.border} bg-black/15 p-4`}
                    >
                      <p className="text-xs text-gray-400">{item.label}</p>
                      <p className={`mt-2 text-3xl font-black ${item.color}`}>
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Route Details */}
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs text-gray-500">Total Distance</p>
                    <p className="mt-2 text-xl font-bold">
                      {preview.route.totalDistanceKm} km
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs text-gray-500">
                      Estimated End-to-End Fare
                    </p>
                    <p className="mt-2 text-xl font-bold text-emerald-300">
                      ৳{preview.route.estimatedFare}
                    </p>
                  </div>
                </div>

                {/* Route Direction */}
                <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <MapPin size={17} className="text-emerald-300" />
                  <span className="text-sm font-semibold">
                    {preview.route.start}
                  </span>
                  <ArrowRight size={16} className="text-rose-300" />
                  <span className="text-sm font-semibold">
                    {preview.route.destination}
                  </span>
                </div>

                {/* Warning */}
                <div className="mb-6 flex gap-3 rounded-xl border border-amber-400/20 bg-amber-500/[0.07] p-4">
                  <AlertCircle
                    size={19}
                    className="mt-0.5 shrink-0 text-amber-300"
                  />
                  <div>
                    <p className="text-sm font-bold text-amber-200">
                      Preview Only — Not Imported
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      {preview.note}
                    </p>
                  </div>
                </div>

                {/* Preview Filters */}
                <div className="mb-5">
                  <h4 className="mb-3 text-sm font-bold">
                    Stoppage Matching Results
                  </h4>

                  <div className="flex flex-wrap gap-2">
                    {previewFilterOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setPreviewFilter(option.value)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          previewFilter === option.value
                            ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                            : "border-white/10 bg-white/[0.04] text-gray-400 hover:bg-white/[0.08]"
                        }`}
                      >
                        {option.label}
                        <span className="ml-2 opacity-70">
                          {option.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview Stop List */}
                <div className="space-y-3">
                  {filteredPreview.map((stop) => (
                    <div
                      key={stop.sequence}
                      className="rounded-2xl border border-white/10 bg-black/15 p-4 transition hover:border-emerald-300/20"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-500/10 text-sm font-black text-emerald-300">
                            {stop.sequence}
                          </div>

                          <div>
                            <h5 className="font-bold">{stop.name}</h5>
                            <p className="mt-1 text-xs text-gray-500">
                              {stop.distanceFromStartKm} km from starting point
                              <span className="mx-2 text-gray-700">•</span>
                              Est. fare ৳{stop.estimatedFare}
                            </p>
                          </div>
                        </div>

                        <MatchBadge status={stop.matchStatus} />
                      </div>

                      {stop.matchStatus === "matched" &&
                        stop.matchedStoppage && (
                          <div className="mt-4 rounded-xl border border-emerald-400/15 bg-emerald-500/[0.06] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-xs font-bold text-emerald-300">
                                  DATABASE MATCH
                                </p>
                                <p className="mt-1 text-sm font-semibold">
                                  {stop.matchedStoppage.name}
                                  {stop.matchedStoppage.nameBn &&
                                    ` (${stop.matchedStoppage.nameBn})`}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {stop.matchedStoppage.area ||
                                    "Area not specified"}
                                </p>
                              </div>

                              <StatusBadge
                                status={
                                  stop.matchedStoppage.verificationStatus
                                }
                              />
                            </div>

                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-3 text-xs text-gray-400">
                              <span className="flex items-center gap-2">
                                <LocateFixed
                                  size={14}
                                  className="text-emerald-300"
                                />
                                {stop.matchedStoppage.coordinates
                                  ? `${stop.matchedStoppage.coordinates[1]}, ${stop.matchedStoppage.coordinates[0]}`
                                  : "Coordinates unavailable"}
                              </span>

                              <span className="break-all">
                                ID: {stop.matchedStoppage.id}
                              </span>
                            </div>
                          </div>
                        )}

                      {stop.matchStatus === "ambiguous" &&
                        stop.possibleMatches &&
                        stop.possibleMatches.length > 0 && (
                          <div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-500/[0.05] p-4">
                            <p className="mb-3 text-xs font-bold text-amber-300">
                              MULTIPLE POSSIBLE MATCHES
                            </p>

                            {stop.possibleMatches.map((match) => (
                              <div
                                key={match.id}
                                className="mb-2 rounded-lg border border-white/10 p-3 last:mb-0"
                              >
                                <p className="text-sm font-semibold">
                                  {match.name}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {match.area || "Area not specified"}
                                  {" • "}
                                  ID: {match.id}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  ))}

                  {filteredPreview.length === 0 && (
                    <div className="rounded-xl border border-white/10 p-8 text-center text-sm text-gray-400">
                      No stoppages found for this filter.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Verification Notice */}
        <div className="mb-8 flex gap-3 rounded-2xl border border-rose-400/20 bg-gradient-to-r from-emerald-500/[0.08] to-rose-500/[0.08] p-5 backdrop-blur-2xl">
          <AlertCircle className="mt-0.5 shrink-0 text-rose-300" size={20} />
          <div>
            <h3 className="text-sm font-bold text-rose-200">
              Verification Actions Not Enabled Yet
            </h3>
            <p className="mt-1 text-xs leading-5 text-gray-400">
              This page currently displays stoppage records. Verify and Reject
              actions will be enabled after secure server-side admin
              authorization is added.
            </p>
          </div>
        </div>

        {/* Search + Filters */}
        <section className="mb-7 rounded-2xl border border-white/15 bg-white/[0.05] p-5 backdrop-blur-2xl">
          <div className="relative mb-5">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by stoppage name or area..."
              className="w-full rounded-xl border border-white/10 bg-[#061a13]/70 py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-emerald-400/40 focus:ring-2 focus:ring-emerald-400/10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                  filter === option.value
                    ? "border-emerald-400/30 bg-gradient-to-r from-emerald-500/20 to-rose-500/20 text-emerald-200 shadow-lg shadow-emerald-500/5"
                    : "border-white/10 bg-white/[0.04] text-gray-400 hover:border-white/20 hover:bg-white/[0.08]"
                }`}
              >
                {option.label}
                <span className="ml-2 opacity-70">{option.count}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* Stoppage List */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-lg font-bold">Registered Stoppages</h3>
            <p className="text-xs text-gray-500">
              {filteredStoppages.length} records
            </p>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-center backdrop-blur-2xl">
              <RefreshCw
                className="mx-auto mb-4 animate-spin text-emerald-400"
                size={28}
              />
              <p className="text-sm text-gray-400">
                Loading stoppage records...
              </p>
            </div>
          ) : filteredStoppages.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-center backdrop-blur-2xl">
              <MapPin className="mx-auto mb-4 text-rose-300" size={32} />
              <h3 className="font-bold">No Stoppages Found</h3>
              <p className="mt-2 text-sm text-gray-400">
                Try changing your search or selected filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {filteredStoppages.map((stop) => (
                <div
                  key={stop._id}
                  className="group relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-emerald-500/[0.10] to-rose-500/[0.08] bg-white/[0.04] p-6 backdrop-blur-2xl transition hover:-translate-y-1 hover:border-emerald-300/30"
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/10 blur-3xl transition group-hover:bg-rose-400/15" />

                  <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <h4 className="text-lg font-bold">{stop.name}</h4>

                      {stop.nameBn && (
                        <p className="mt-1 text-sm text-emerald-200/80">
                          {stop.nameBn}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-gray-400">
                        {stop.area || "Area not specified"}
                      </p>
                    </div>

                    <StatusBadge status={stop.verificationStatus} />
                  </div>

                  <div className="relative mt-5 space-y-3 border-t border-white/10 pt-5">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <LocateFixed size={15} className="text-emerald-300" />
                      <span>
                        {stop.location?.coordinates
                          ? `${stop.location.coordinates[1]}, ${stop.location.coordinates[0]}`
                          : "Coordinates unavailable"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <ShieldCheck size={15} className="text-rose-300" />
                      <span>Source: {stop.source || "Unknown"}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock size={15} className="text-emerald-300" />
                      <span>
                        Added:{" "}
                        {stop.createdAt
                          ? new Date(stop.createdAt).toLocaleDateString()
                          : "Date unavailable"}
                      </span>
                    </div>
                  </div>

                  <div className="relative mt-6 flex gap-3">
                    <button
                      disabled={updatingId === stop._id || stop.verificationStatus === "verified"}
                      onClick={() => updateVerification(stop._id, "verified")}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckCircle2 size={15} />
                      Verify
                    </button>

                    <button
                      disabled={updatingId === stop._id || stop.verificationStatus === "rejected"}
                      onClick={() => updateVerification(stop._id, "rejected")}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <XCircle size={15} />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
