"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ListingCard } from "@/components/ListingCard";
import type { FoodListing } from "@/types/foodloop";

export default function MyListingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<FoodListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const loadListings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/listings?donorId=${user.id}&status=${filter}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const d = await res.json();
        setListings(d.listings ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user, filter]);

  useEffect(() => {
    if (user) loadListings();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, loadListings]);

  if (!authLoading && !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Sign in to view your listings</h1>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Donations</h1>
          <p className="text-sm text-stone-600">
            Manage active surplus listings and review completed or expired history.
          </p>
        </div>

        <Link
          href="/listings/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          <PlusCircle className="w-4 h-4" />
          New Listing
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "available", "claimed", "picked_up", "delivered", "expired", "cancelled"].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border ${
                filter === st
                  ? "bg-emerald-800 text-white border-emerald-800"
                  : "bg-white text-stone-700 border-stone-300"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          )
        )}
      </div>

      {loading ? (
        <div className="h-44 rounded-2xl bg-white border border-stone-200 animate-pulse" />
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
          <h2 className="font-bold text-lg">No listings found</h2>
          <p className="text-sm text-stone-600">
            Post your first surplus food listing to connect with verified NGOs.
          </p>
          <Link
            href="/listings/new"
            className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
          >
            Create Listing
          </Link>
        </div>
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
