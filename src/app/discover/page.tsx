"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { List, Map as MapIcon, RefreshCw, Search, ShieldCheck, SlidersHorizontal, AlertTriangle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ListingCard } from "@/components/ListingCard";

const DiscoverMap = dynamic(
  () => import("@/components/DiscoverMap").then((m) => m.DiscoverMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] rounded-3xl bg-white border border-stone-200 animate-pulse" />
    ),
  }
);
import {
  COMMON_ALLERGENS,
  DIETARY_TAGS,
  FOOD_CATEGORIES,
  STORAGE_REQUIREMENTS,
  type FoodListing,
} from "@/types/foodloop";

export default function DiscoverPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<FoodListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dietary, setDietary] = useState("all");
  const [excludeAllergen, setExcludeAllergen] = useState("none");
  const [storage, setStorage] = useState("all");
  const [status, setStatus] = useState("available");
  const [sort, setSort] = useState<"expiring_soonest" | "nearest" | "newest">(
    "expiring_soonest"
  );

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (category !== "all") params.set("category", category);
      if (dietary !== "all") params.set("dietary", dietary);
      if (excludeAllergen !== "none")
        params.set("excludeAllergen", excludeAllergen);
      if (storage !== "all") params.set("storage", storage);
      params.set("status", status);
      params.set("sort", sort);

      const res = await fetch(`/api/listings?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, category, dietary, excludeAllergen, storage, status, sort]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    const timer = setInterval(fetchListings, 30000);
    return () => clearInterval(timer);
  }, [fetchListings]);

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
    setDietary("all");
    setExcludeAllergen("none");
    setStorage("all");
    setStatus("available");
    setSort("expiring_soonest");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Discover Surplus Food
          </h1>
          <p className="text-sm text-stone-600">
            Live feed of available donations sorted by urgency and distance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchListings}
            aria-label="Refresh feed"
            className="p-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === "list"
                  ? "bg-emerald-800 text-white"
                  : "text-stone-700"
              }`}
            >
              <List className="w-4 h-4" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                viewMode === "map"
                  ? "bg-emerald-800 text-white"
                  : "text-stone-700"
              }`}
            >
              <MapIcon className="w-4 h-4" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Receiver Organization Context Banner */}
      {user?.role === "receiver" && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 text-sm ${
            user.organization?.verificationStatus === "approved"
              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
              : "bg-amber-50 border-amber-300 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {user.organization?.verificationStatus === "approved" ? (
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">
                {user.organization?.name ?? user.fullName} —{" "}
                <span className="capitalize">
                  {user.organization?.verificationStatus ?? "pending"}
                </span>{" "}
                NGO
              </div>
              <p className="text-xs mt-0.5">
                {user.organization?.verificationStatus === "approved"
                  ? "Your organization is verified. Select any available listing below to review and claim full or partial quantities."
                  : "Only approved NGOs can claim food. You can browse listings now, or contact admin@foodloop.demo for verification."}
              </p>
            </div>
          </div>
          <Link
            href="/my-claims"
            className="px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            My Claims
          </Link>
        </div>
      )}

      {/* Search & Sort Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food item, donor, or street..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <select
            aria-label="Sort listings"
            value={sort}
            onChange={(e) =>
              setSort(
                e.target.value as "expiring_soonest" | "nearest" | "newest"
              )
            }
            className="rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white font-medium"
          >
            <option value="expiring_soonest">Expiring soonest</option>
            <option value="nearest">Nearest first</option>
            <option value="newest">Newest posted</option>
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-sm font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="pt-3 border-t border-stone-100 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="all">All categories</option>
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Dietary Tag
              </label>
              <select
                value={dietary}
                onChange={(e) => setDietary(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="all">Any diet</option>
                {DIETARY_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Exclude Allergen
              </label>
              <select
                value={excludeAllergen}
                onChange={(e) => setExcludeAllergen(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="none">No exclusion</option>
                {COMMON_ALLERGENS.map((a) => (
                  <option key={a} value={a}>
                    Free of {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Storage
              </label>
              <select
                value={storage}
                onChange={(e) => setStorage(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="all">Any storage</option>
                {STORAGE_REQUIREMENTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="available">Available only</option>
                <option value="all">All statuses</option>
                <option value="claimed">Claimed</option>
                <option value="delivered">Delivered</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {loading && listings.length === 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-white border border-stone-200 animate-pulse p-4"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-stone-900">
            No listings match your filters
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Try clearing some filters or switching status to &ldquo;All
            statuses&rdquo; to see recent donations.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900"
            >
              Clear Filters
            </button>
            {status === "available" && (
              <button
                type="button"
                onClick={() => setStatus("all")}
                className="px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50"
              >
                Show All Statuses
              </button>
            )}
          </div>
        </div>
      ) : viewMode === "map" ? (
        <DiscoverMap listings={listings} timezone={user?.timezone} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
