"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  PackageCheck,
  PlusCircle,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { ListingCard } from "@/components/ListingCard";
import type { Claim, FoodListing, ImpactMetrics } from "@/types/foodloop";
import { formatDateTime, getStatusBadgeInfo } from "@/lib/utils";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [metrics, setMetrics] = useState<ImpactMetrics | null>(null);
  const [listings, setListings] = useState<FoodListing[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    Promise.all([
      fetch("/api/impact?scope=personal", { cache: "no-store" }).then((r) =>
        r.json()
      ),
      fetch(
        user.role === "donor"
          ? `/api/listings?donorId=${user.id}&status=all`
          : "/api/listings?status=available",
        { cache: "no-store" }
      ).then((r) => r.json()),
      fetch("/api/claims", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : { claims: [] }
      ),
    ])
      .then(([mData, lData, cData]) => {
        setMetrics(mData.metrics ?? null);
        setListings(lData.listings ?? []);
        setClaims(cData.claims ?? []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="h-44 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="text-2xl font-bold">Sign in to view your dashboard</h1>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const orgStatus = user.organization?.verificationStatus;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            {user.role} Dashboard
          </span>
          <h1 className="text-2xl font-bold text-stone-900">
            Welcome, {user.fullName}
          </h1>
          <p className="text-sm text-stone-600">{user.city}</p>
        </div>

        {user.role === "donor" && (
          <Link
            href="/listings/new"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900"
          >
            <PlusCircle className="w-4 h-4" />
            Post Surplus Food
          </Link>
        )}

        {user.role === "receiver" && (
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900"
          >
            Browse Available Food
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}

        {user.role === "volunteer" && (
          <Link
            href="/volunteer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900"
          >
            <Truck className="w-4 h-4" />
            Open Delivery Tasks
          </Link>
        )}

        {user.role === "admin" && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900"
          >
            <ShieldCheck className="w-4 h-4" />
            Open Admin Console
          </Link>
        )}
      </div>

      {/* Pending NGO Verification Banner */}
      {user.role === "receiver" && orgStatus !== "approved" && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 flex items-start gap-3 text-amber-950">
          <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-bold">
              Organization Verification:{" "}
              <span className="capitalize">{orgStatus ?? "pending"}</span>
            </div>
            <p className="text-xs leading-relaxed">
              {orgStatus === "rejected"
                ? "Your organization verification was not approved, so claiming food is disabled. Contact our admin team at admin@foodloop.demo or update your organization details in Settings."
                : "Your NGO account is awaiting admin review. Only approved NGOs can claim food. You can browse available listings now; to follow up on verification, contact admin@foodloop.demo."}
            </p>
          </div>
        </div>
      )}

      {/* Impact Summary */}
      {metrics && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900">
              {user.role === "admin" ? "Platform Impact" : "Your Impact"}
            </h2>
            {user.isDemo && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
                Demo data — sample figures, not live activity
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="text-2xl font-extrabold text-emerald-900">
                {metrics.mealsRescued}
              </div>
              <div className="text-xs text-stone-600 mt-0.5">
                Meals / servings rescued
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="text-2xl font-extrabold text-emerald-900">
                {metrics.kgRescued} kg
              </div>
              <div className="text-xs text-stone-600 mt-0.5">
                Weight rescued
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="text-2xl font-extrabold text-emerald-900">
                {metrics.completedDonations}
              </div>
              <div className="text-xs text-stone-600 mt-0.5">
                Completed donations
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="text-2xl font-extrabold text-orange-700">
                ~{metrics.estimatedCo2AvoidedKg} kg
              </div>
              <div className="text-xs text-stone-600 mt-0.5">
                Est. CO₂e avoided
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active Claims / Incoming Pickups */}
      {claims.length > 0 && (
        <section className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-emerald-800" />
              {user.role === "donor"
                ? "Recent Claims on Your Donations"
                : "Your Recent Claims"}
            </h2>
            {user.role === "receiver" && (
              <Link
                href="/my-claims"
                className="text-xs font-semibold text-emerald-800 hover:underline"
              >
                Manage all claims
              </Link>
            )}
          </div>

          <div className="divide-y divide-stone-100">
            {claims.slice(0, 4).map((c) => {
              const badge = getStatusBadgeInfo(c.status);
              return (
                <div
                  key={c.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <Link
                      href={`/listings/${c.listingId}`}
                      className="font-semibold text-sm hover:text-emerald-800"
                    >
                      {c.listingTitle}
                    </Link>
                    <div className="text-xs text-stone-600">
                      {c.quantityClaimed} {c.listingUnit} • {c.organizationName}{" "}
                      • Deadline{" "}
                      {formatDateTime(c.pickupDeadline, user.timezone)}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Listings Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-800" />
            {user.role === "donor"
              ? "Your Recent Listings"
              : "Available Food Nearby"}
          </h2>
          <Link
            href={user.role === "donor" ? "/my-listings" : "/discover"}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            View all
          </Link>
        </div>

        {listings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-600">
            No listings to show right now.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.slice(0, 6).map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
