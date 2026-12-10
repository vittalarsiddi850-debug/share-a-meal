"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, Trash2, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import type {
  AuditEvent,
  FoodListing,
  ImpactMetrics,
  ListingReport,
  Organization,
  UserProfile,
} from "@/types/foodloop";
import { formatDateTime, getStatusBadgeInfo } from "@/lib/utils";

interface AdminOverview {
  organizations: Organization[];
  users: UserProfile[];
  listings: FoodListing[];
  reports: ListingReport[];
  auditEvents: AuditEvent[];
  metrics: ImpactMetrics;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") loadOverview();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading, loadOverview]);

  const reviewOrg = async (
    organizationId: string,
    decision: "approved" | "rejected"
  ) => {
    setBusyId(organizationId);
    try {
      await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_org",
          organizationId,
          decision,
        }),
      });
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  const removeListing = async (listingId: string) => {
    setBusyId(listingId);
    try {
      await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "remove_listing",
          listingId,
          reason: "Removed by platform admin during moderation review",
        }),
      });
      await loadOverview();
    } finally {
      setBusyId(null);
    }
  };

  if (!authLoading && user?.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Admin Access Required</h1>
        <p className="text-sm text-stone-600">
          Only platform administrators can access moderation and NGO approvals.
        </p>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="h-44 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      </div>
    );
  }

  const pendingOrgs = data.organizations.filter(
    (o) => o.verificationStatus === "pending"
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Admin Moderation & Approvals
        </h1>
        <p className="text-sm text-stone-600">
          Verify NGO accounts, moderate listings, and review platform activity.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-2xl font-extrabold text-amber-700">
            {pendingOrgs.length}
          </div>
          <div className="text-xs text-stone-600">Pending NGO approvals</div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-2xl font-extrabold text-emerald-900">
            {data.metrics.activeListings}
          </div>
          <div className="text-xs text-stone-600">Active listings</div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-2xl font-extrabold text-emerald-900">
            {data.users.length}
          </div>
          <div className="text-xs text-stone-600">Registered users</div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-2xl font-extrabold text-rose-700">
            {data.reports.length}
          </div>
          <div className="text-xs text-stone-600">Listing reports</div>
        </div>
      </div>

      {/* NGO Verification Queue */}
      <section className="bg-white rounded-3xl border border-stone-200 p-5 space-y-4">
        <h2 className="font-bold text-lg">NGO & Receiver Organizations</h2>
        <div className="divide-y divide-stone-100">
          {data.organizations.map((org) => (
            <div
              key={org.id}
              className="py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{org.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                      org.verificationStatus === "approved"
                        ? "bg-emerald-100 text-emerald-900"
                        : org.verificationStatus === "rejected"
                        ? "bg-rose-100 text-rose-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {org.verificationStatus}
                  </span>
                </div>
                <div className="text-xs text-stone-600 mt-0.5">
                  Reg ID: {org.registrationNumber} • Contact: {org.contactPerson}{" "}
                  ({org.phone}) • {org.address}
                </div>
                {org.verificationDocName && (
                  <div className="text-xs text-stone-500 mt-0.5">
                    Document: {org.verificationDocName}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {org.verificationStatus !== "approved" && (
                  <button
                    type="button"
                    disabled={busyId === org.id}
                    onClick={() => reviewOrg(org.id, "approved")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {org.verificationStatus !== "rejected" && (
                  <button
                    type="button"
                    disabled={busyId === org.id}
                    onClick={() => reviewOrg(org.id, "rejected")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reports */}
      {data.reports.length > 0 && (
        <section className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-700" />
            Safety Reports
          </h2>
          <div className="divide-y divide-stone-100">
            {data.reports.map((r) => (
              <div
                key={r.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <Link
                    href={`/listings/${r.listingId}`}
                    className="font-bold text-sm hover:underline"
                  >
                    {r.listingTitle}
                  </Link>
                  <div className="text-stone-600">
                    Reported by {r.reporterName}: &ldquo;{r.reason}&rdquo;
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeListing(r.listingId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Listing
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Listings Moderation */}
      <section className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3">
        <h2 className="font-bold text-lg">All Platform Listings</h2>
        <div className="divide-y divide-stone-100">
          {data.listings.map((l) => {
            const badge = getStatusBadgeInfo(l.status, l.pickupDeadline);
            return (
              <div
                key={l.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/listings/${l.id}`}
                      className="font-semibold text-sm hover:text-emerald-800"
                    >
                      {l.title}
                    </Link>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-xs text-stone-600">
                    {l.donorName} • {l.remainingQuantity}/{l.quantity} {l.unit}
                  </div>
                </div>

                {l.status !== "removed" && (
                  <button
                    type="button"
                    disabled={busyId === l.id}
                    onClick={() => removeListing(l.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Audit History */}
      <section className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3">
        <h2 className="font-bold text-lg">Moderation & Audit Log</h2>
        <div className="divide-y divide-stone-100 text-xs">
          {data.auditEvents.map((ev) => (
            <div key={ev.id} className="py-2.5 flex justify-between gap-4">
              <div>
                <span className="font-bold">{ev.actorName}</span>: {ev.details}
              </div>
              <span className="text-stone-400 shrink-0">
                {formatDateTime(ev.createdAt, user?.timezone)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
