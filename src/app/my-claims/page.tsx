"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Phone, Truck, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { DonationTimeline } from "@/components/DonationTimeline";
import type { Claim } from "@/types/foodloop";
import { formatDateTime, getStatusBadgeInfo, getStorageLabel } from "@/lib/utils";

export default function MyClaimsPage() {
  const { user, loading: authLoading, refreshNotifications } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/claims", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setClaims(d.claims ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadClaims();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, loadClaims]);

  const updateStatus = async (
    claimId: string,
    status: "picked_up" | "delivered" | "cancelled"
  ) => {
    setError("");
    setBusyId(claimId);
    try {
      const res = await fetch(`/api/claims/${claimId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Unable to update claim");
        return;
      }
      await loadClaims();
      await refreshNotifications();
    } finally {
      setBusyId(null);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Sign in to view your claims</h1>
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
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            My Claims & Tracking
          </h1>
          <p className="text-sm text-stone-600">
            Track pickup deadlines, donor contacts, and mark donations as picked
            up or delivered.
          </p>
        </div>
        <Link
          href="/discover"
          className="px-4 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Find More Food
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-44 rounded-2xl bg-white border border-stone-200 animate-pulse" />
      ) : claims.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
          <h2 className="font-bold text-lg">No claims yet</h2>
          <p className="text-sm text-stone-600">
            Browse available surplus food listings and claim what your community
            needs.
          </p>
          <Link
            href="/discover"
            className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
          >
            Browse Listings
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((c) => {
            const badge = getStatusBadgeInfo(c.status);
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border mb-1.5 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <Link
                      href={`/listings/${c.listingId}`}
                      className="block font-bold text-lg text-stone-900 hover:text-emerald-800"
                    >
                      {c.listingTitle}
                    </Link>
                    <p className="text-xs text-stone-600">
                      Claimed: <strong>{c.quantityClaimed} {c.listingUnit}</strong>{" "}
                      • {getStorageLabel(c.listingStorage)} • Deadline:{" "}
                      {formatDateTime(c.pickupDeadline, user?.timezone)}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-xs bg-stone-50 rounded-xl p-3 border border-stone-200">
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0 text-emerald-800" />
                    <span>
                      <strong>Pickup:</strong> {c.pickupAddress}
                      {c.pickupInstructions ? ` (${c.pickupInstructions})` : ""}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Phone className="w-4 h-4 shrink-0 text-emerald-800" />
                    <span>
                      <strong>Contact:</strong> {c.pickupContactName} —{" "}
                      {c.pickupContactPhone}
                    </span>
                  </div>
                </div>

                {c.volunteerName && (
                  <div className="flex items-center gap-2 text-xs text-sky-900 bg-sky-50 px-3 py-2 rounded-lg border border-sky-200">
                    <Truck className="w-4 h-4" />
                    <span>Assigned volunteer: {c.volunteerName}</span>
                  </div>
                )}

                <DonationTimeline
                  currentStatus={c.status}
                  timezone={user?.timezone}
                  claimedAt={c.claimedAt}
                  pickedUpAt={c.pickedUpAt}
                  deliveredAt={c.deliveredAt}
                  cancelledAt={c.cancelledAt}
                />

                <div className="flex flex-wrap gap-2 pt-1">
                  {c.status === "claimed" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => updateStatus(c.id, "picked_up")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-60"
                      >
                        <Truck className="w-4 h-4" />
                        Mark Picked Up
                      </button>
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => updateStatus(c.id, "cancelled")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 disabled:opacity-60"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel Claim
                      </button>
                    </>
                  )}

                  {c.status === "picked_up" && (
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => updateStatus(c.id, "delivered")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
