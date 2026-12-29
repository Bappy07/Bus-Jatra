
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BusFront,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  MapPin,
  Route as RouteIcon,
  Ruler,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";

interface Stoppage {
  _id: string;
  name: string;
  nameBn?: string;
  area?: string;
  isActive?: boolean;
}

interface BusRoute {
  _id: string;
  name: string;
  routeCode: string;
  startPoint: string | Stoppage;
  endPoint: string | Stoppage;
  stoppages?: {
    stoppageId: string | Stoppage;
    sequence: number;
  }[];
  totalDistanceKm?: number;
  estimatedDurationMinutes?: number;
  verificationStatus?: "pending" | "verified" | "rejected";
  isActive?: boolean;
}

interface RouteForm {
  name: string;
  routeCode: string;
  startPoint: string;
  endPoint: string;
  totalDistanceKm: string;
  estimatedDurationMinutes: string;
}

const emptyForm: RouteForm = {
  name: "",
  routeCode: "",
  startPoint: "",
  endPoint: "",
  totalDistanceKm: "",
  estimatedDurationMinutes: "",
};

export default function AdminRoutesPage() {
  const { lang } = useLanguage();
  const bn = lang === "bn";

  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [stoppages, setStoppages] = useState<Stoppage[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<BusRoute | null>(null);
  const [form, setForm] = useState<RouteForm>(emptyForm);

  const t = {
    title: bn ? "রুট ম্যানেজমেন্ট" : "Route Management",
    subtitle: bn
      ? "BUS JATRA-এর সকল বাস রুট পরিচালনা করুন"
      : "Manage all bus routes in BUS JATRA",
    dashboard: bn ? "ড্যাশবোর্ড" : "Dashboard",
    addRoute: bn ? "নতুন রুট যোগ করুন" : "Add New Route",
    search: bn ? "রুটের নাম বা কোড খুঁজুন..." : "Search route name or code...",
    refresh: bn ? "রিফ্রেশ" : "Refresh",
    total: bn ? "মোট রুট" : "Total Routes",
    active: bn ? "সক্রিয় রুট" : "Active Routes",
    pending: bn ? "যাচাই অপেক্ষমাণ" : "Pending Verification",
    routeName: bn ? "রুটের নাম" : "Route Name",
    routeCode: bn ? "রুট কোড" : "Route Code",
    start: bn ? "শুরুর স্টপ" : "Starting Stop",
    end: bn ? "শেষের স্টপ" : "Ending Stop",
    distance: bn ? "দূরত্ব (কিমি)" : "Distance (KM)",
    duration: bn ? "সময় (মিনিট)" : "Duration (Minutes)",
    status: bn ? "যাচাই অবস্থা" : "Verification Status",
    actions: bn ? "অ্যাকশন" : "Actions",
    save: bn ? "সংরক্ষণ করুন" : "Save Route",
    update: bn ? "আপডেট করুন" : "Update Route",
    cancel: bn ? "বাতিল" : "Cancel",
    edit: bn ? "এডিট" : "Edit",
    deactivate: bn ? "নিষ্ক্রিয় করুন" : "Deactivate",
    pendingStatus: bn ? "অপেক্ষমাণ" : "Pending",
    verified: bn ? "যাচাইকৃত" : "Verified",
    rejected: bn ? "প্রত্যাখ্যাত" : "Rejected",
    noRoutes: bn ? "কোনো রুট পাওয়া যায়নি" : "No routes found",
    loading: bn ? "রুট লোড হচ্ছে..." : "Loading routes...",
    select: bn ? "স্টপ নির্বাচন করুন" : "Select Stoppage",
    confirmDelete: bn
      ? "এই রুটটি নিষ্ক্রিয় করতে চান?"
      : "Do you want to deactivate this route?",
    error: bn ? "কিছু একটা সমস্যা হয়েছে" : "Something went wrong",
    successAdd: bn ? "রুট যোগ হয়েছে" : "Route created successfully",
    successUpdate: bn ? "রুট আপডেট হয়েছে" : "Route updated successfully",
    successDelete: bn ? "রুট নিষ্ক্রিয় হয়েছে" : "Route deactivated successfully",
    required: bn ? "সব প্রয়োজনীয় তথ্য পূরণ করুন" : "Please fill in all required fields",
    routeInfo: bn ? "রুটের তথ্য" : "Route Information",
    routeDetails: bn ? "রুটের বিবরণ" : "Route Details",
  };

  const getStopName = (value: string | Stoppage | undefined) => {
    if (!value) return "—";

    if (typeof value === "string") {
      const found = stoppages.find((stop) => stop._id === value);
      return found ? (bn ? found.nameBn || found.name : found.name) : value;
    }

    return bn ? value.nameBn || value.name : value.name;
  };

  const getStopId = (value: string | Stoppage | undefined) => {
    if (!value) return "";
    return typeof value === "string" ? value : value._id;
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [routesResponse, stoppagesResponse] = await Promise.all([
        fetch("/api/v1/city/routes?includePending=true", { cache: "no-store" }),
        fetch("/api/v1/city/stoppages?includePending=true", { cache: "no-store" }),
      ]);

      const routesJson = await routesResponse.json();
      const stoppagesJson = await stoppagesResponse.json();

      if (!routesResponse.ok || routesJson.success === false) {
        throw new Error(routesJson.message || "Failed to load routes");
      }

      if (!stoppagesResponse.ok || stoppagesJson.success === false) {
        throw new Error(stoppagesJson.message || "Failed to load stoppages");
      }

      setRoutes(routesJson.data || []);
      setStoppages(stoppagesJson.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setLoading(false);
    }
  }, [t.error]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredRoutes = routes.filter((route) => {
    const query = search.toLowerCase();

    return (
      route.name?.toLowerCase().includes(query) ||
      route.routeCode?.toLowerCase().includes(query) ||
      getStopName(route.startPoint).toLowerCase().includes(query) ||
      getStopName(route.endPoint).toLowerCase().includes(query)
    );
  });

  const activeCount = routes.filter((route) => route.isActive !== false).length;

  const pendingCount = routes.filter(
    (route) => route.verificationStatus === "pending"
  ).length;

  const openAddModal = () => {
    setEditingRoute(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (route: BusRoute) => {
    setEditingRoute(route);

    setForm({
      name: route.name || "",
      routeCode: route.routeCode || "",
      startPoint: getStopId(route.startPoint),
      endPoint: getStopId(route.endPoint),
      totalDistanceKm: String(route.totalDistanceKm ?? ""),
      estimatedDurationMinutes: String(
        route.estimatedDurationMinutes ?? ""
      ),
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (
      !form.name.trim() ||
      !form.routeCode.trim() ||
      !form.startPoint ||
      !form.endPoint
    ) {
      setError(t.required);
      return;
    }

    if (form.startPoint === form.endPoint) {
      setError(
        bn
          ? "শুরু এবং শেষ স্টপ আলাদা হতে হবে"
          : "Starting and ending stops must be different"
      );
      return;
    }

    const distance = Number(form.totalDistanceKm);
    const duration = Number(form.estimatedDurationMinutes);

    if (!Number.isFinite(distance) || distance <= 0) {
      setError(
        bn
          ? "Distance অবশ্যই 0-এর বেশি হতে হবে"
          : "Distance must be greater than 0"
      );
      return;
    }

    if (!Number.isInteger(duration) || duration <= 0) {
      setError(
        bn
          ? "Duration অবশ্যই Positive Integer হতে হবে"
          : "Duration must be a positive integer"
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        routeCode: form.routeCode.trim().toUpperCase(),
        startPoint: form.startPoint,
        endPoint: form.endPoint,
        stoppages: [
          {
            stoppageId: form.startPoint,
            sequence: 1,
          },
          {
            stoppageId: form.endPoint,
            sequence: 2,
          },
        ],
        totalDistanceKm: distance,
        estimatedDurationMinutes: duration,
        source: "manual",
      };

      const url = editingRoute
        ? `/api/v1/city/routes/${editingRoute._id}`
        : "/api/v1/city/routes";

      const response = await fetch(url, {
        method: editingRoute ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        const validationErrors = result.errors?.fieldErrors;

        if (validationErrors) {
          const details = Object.entries(validationErrors)
            .map(([field, messages]) => {
              return `${field}: ${(messages as string[]).join(", ")}`;
            })
            .join("\n");

          throw new Error(details || result.message || t.error);
        }

        throw new Error(result.message || t.error);
      }

      setSuccess(editingRoute ? t.successUpdate : t.successAdd);
      setModalOpen(false);
      setForm(emptyForm);
      setEditingRoute(null);

      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (route: BusRoute) => {
    if (!window.confirm(t.confirmDelete)) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/v1/city/routes/${route._id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || t.error);
      }

      setSuccess(t.successDelete);
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
    }
  };

  const statusBadge = (status?: string) => {
    if (status === "verified") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck size={13} />
          {t.verified}
        </span>
      );
    }

    if (status === "rejected") {
      return (
        <span className="inline-flex items-center rounded-full border border-rose-400/20 bg-rose-400/10 px-3 py-1 text-xs font-semibold text-rose-300">
          {t.rejected}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
        {t.pendingStatus}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#061a13] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/admin"
              className="mb-4 inline-flex items-center gap-2 text-sm text-emerald-300 transition hover:text-rose-300"
            >
              <ArrowRight className="rotate-180" size={16} />
              {t.dashboard}
            </Link>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              <span className="bg-gradient-to-r from-emerald-300 via-white to-rose-300 bg-clip-text text-transparent">
                {t.title}
              </span>
            </h1>

            <p className="mt-2 text-sm text-white/50">{t.subtitle}</p>
          </div>

          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:scale-[1.02]"
          >
            <Plus size={18} />
            {t.addRoute}
          </button>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/50">{t.total}</span>
              <RouteIcon className="text-emerald-300" size={22} />
            </div>
            <p className="mt-3 text-3xl font-extrabold">{routes.length}</p>
          </div>

          <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.05] p-5 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/50">{t.active}</span>
              <BusFront className="text-emerald-300" size={22} />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-emerald-300">
              {activeCount}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-400/15 bg-rose-400/[0.05] p-5 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/50">{t.pending}</span>
              <AlertCircle className="text-rose-300" size={22} />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-rose-300">
              {pendingCount}
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.search}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-emerald-400/40"
            />
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white/70 transition hover:text-emerald-300 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            {t.refresh}
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-4 text-sm text-rose-300">
            <AlertCircle size={18} />
            <span className="whitespace-pre-line">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] p-4 text-sm text-emerald-300">
            {success}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-bold text-white">{t.routeDetails}</h2>
            <span className="text-xs text-white/40">
              {filteredRoutes.length} {bn ? "টি রুট" : "routes"}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[250px] items-center justify-center gap-3 text-white/50">
              <LoaderCircle className="animate-spin text-emerald-300" />
              {t.loading}
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 text-white/40">
              <RouteIcon size={42} className="text-white/15" />
              <p>{t.noRoutes}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.025] text-xs uppercase tracking-wider text-white/40">
                    <th className="px-5 py-4">{t.routeCode}</th>
                    <th className="px-5 py-4">{t.routeName}</th>
                    <th className="px-5 py-4">{t.start}</th>
                    <th className="px-5 py-4">{t.end}</th>
                    <th className="px-5 py-4">{t.distance}</th>
                    <th className="px-5 py-4">{t.status}</th>
                    <th className="px-5 py-4">{t.actions}</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRoutes.map((route) => (
                    <tr
                      key={route._id}
                      className="border-b border-white/[0.06] transition hover:bg-white/[0.035]"
                    >
                      <td className="px-5 py-4">
                        <span className="rounded-lg border border-emerald-400/15 bg-emerald-400/[0.07] px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                          {route.routeCode}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{route.name}</p>
                        <p className="mt-1 text-xs text-white/35">
                          {route.isActive === false
                            ? bn ? "নিষ্ক্রিয়" : "Inactive"
                            : bn ? "সক্রিয়" : "Active"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-white/65">
                        <span className="inline-flex items-center gap-2">
                          <MapPin size={14} className="text-emerald-300" />
                          {getStopName(route.startPoint)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-white/65">
                        <span className="inline-flex items-center gap-2">
                          <MapPin size={14} className="text-rose-300" />
                          {getStopName(route.endPoint)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-white/60">
                        <span className="inline-flex items-center gap-1">
                          <Ruler size={14} />
                          {route.totalDistanceKm ?? 0} km
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {statusBadge(route.verificationStatus)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(route)}
                            title={t.edit}
                            className="rounded-lg border border-emerald-400/15 bg-emerald-400/[0.06] p-2 text-emerald-300 transition hover:bg-emerald-400/15"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            onClick={() => handleDeactivate(route)}
                            title={t.deactivate}
                            className="rounded-lg border border-rose-400/15 bg-rose-400/[0.06] p-2 text-rose-300 transition hover:bg-rose-400/15"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md">
            <div className="my-6 w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0b251b] p-6 shadow-2xl sm:p-8">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold">
                    <span className="bg-gradient-to-r from-emerald-300 to-rose-300 bg-clip-text text-transparent">
                      {editingRoute ? t.edit : t.addRoute}
                    </span>
                  </h2>
                  <p className="mt-2 text-xs text-white/40">{t.routeInfo}</p>
                </div>

                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-white/50 transition hover:text-rose-300"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.routeName} *
                  </label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Mirpur to Motijheel"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm outline-none placeholder:text-white/25 focus:border-emerald-400/40"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.routeCode} *
                  </label>
                  <input
                    value={form.routeCode}
                    onChange={(e) => setForm({ ...form, routeCode: e.target.value })}
                    placeholder="MIR-001"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm uppercase outline-none placeholder:text-white/25 focus:border-emerald-400/40"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.distance}
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={form.totalDistanceKm}
                    onChange={(e) => setForm({ ...form, totalDistanceKm: e.target.value })}
                    placeholder="15.5"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm outline-none placeholder:text-white/25 focus:border-emerald-400/40"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.start} *
                  </label>
                  <select
                    value={form.startPoint}
                    onChange={(e) => setForm({ ...form, startPoint: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#10271d] px-4 py-3 text-sm text-white outline-none focus:border-emerald-400/40"
                  >
                    <option value="">{t.select}</option>
                    {stoppages.filter((stop) => stop.isActive !== false).map((stop) => (
                      <option key={stop._id} value={stop._id}>
                        {bn ? stop.nameBn || stop.name : stop.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.end} *
                  </label>
                  <select
                    value={form.endPoint}
                    onChange={(e) => setForm({ ...form, endPoint: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#10271d] px-4 py-3 text-sm text-white outline-none focus:border-rose-400/40"
                  >
                    <option value="">{t.select}</option>
                    {stoppages.filter((stop) => stop.isActive !== false).map((stop) => (
                      <option key={stop._id} value={stop._id}>
                        {bn ? stop.nameBn || stop.name : stop.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-white/70">
                    {t.duration}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.estimatedDurationMinutes}
                    onChange={(e) => setForm({ ...form, estimatedDurationMinutes: e.target.value })}
                    placeholder="45"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm outline-none placeholder:text-white/25 focus:border-emerald-400/40"
                  />
                </div>
              </div>

              {error && (
                <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-3 text-sm text-rose-300">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span className="whitespace-pre-line">{error}</span>
                </div>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white/60 transition hover:text-white"
                >
                  {t.cancel}
                </button>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-rose-500 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
                >
                  {saving && <LoaderCircle size={16} className="animate-spin" />}
                  {editingRoute ? t.update : t.save}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
