"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  Flag,
  Lock,
  MapPin,
  Phone,
  ShieldAlert,
  Thermometer,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { DonationTimeline } from "@/components/DonationTimeline";
import type { FoodListing } from "@/types/foodloop";
import {
  formatDateTime,
  formatTimeRemaining,
  getCategoryLabel,
  getStatusBadgeInfo,
  getStorageLabel,
  isAlmostExpired,
} from "@/lib/utils";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshNotifications } = useAuth();

  const [listing, setListing] = useState<FoodListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [claimQty, setClaimQty] = useState("1");
  const [needsVolunteer, setNeedsVolunteer] = useState(false);
  const [claimNotes, setClaimNotes] = useState("");
  const [reviewingClaim, setReviewingClaim] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [actionError, setActionError] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const fetchListing = useCallback(async () => {
    try {
      const res = await fetch(`/api/listings/${id}`, { cache: "no-store" });
      if (!res.ok) {
        setError("Listing not found");
        return;
      }
      const data = await res.json();
      setListing(data.listing);
      setClaimQty(String(data.listing.remainingQuantity || 1));
    } catch {
      setError("Unable to load listing");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchListing();
  }, [fetchListing]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setActionError("");
    setFeedback("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          quantity: Number(claimQty),
          needsVolunteerDelivery: needsVolunteer,
          notes: claimNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Unable to claim listing");
        return;
      }
      setFeedback(
        `Claim confirmed for ${data.claim.quantityClaimed} ${listing.unit}! Pickup contact details are now unlocked.`
      );
      setReviewingClaim(false);
      await fetchListing();
      await refreshNotifications();
    } catch {
      setActionError("Network error while claiming.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelListing = async () => {
    if (!listing) return;
    setActionError("");
    const res = await fetch(`/api/listings/${listing.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Cancelled by donor/admin" }),
    });
    if (res.ok) {
      await fetchListing();
    } else {
      const d = await res.json();
      setActionError(d.error ?? "Failed to cancel listing");
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    const res = await fetch(`/api/listings/${listing.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason }),
    });
    if (res.ok) {
      setReportOpen(false);
      setReportReason("");
      setFeedback("Report submitted for admin review.");
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-64 rounded-3xl bg-white border border-stone-200 animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">{error || "Listing not found"}</h1>
        <Link
          href="/discover"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Back to Discover
        </Link>
      </div>
    );
  }

  const badge = getStatusBadgeInfo(listing.status, listing.pickupDeadline);
  const urgent = isAlmostExpired(listing.pickupDeadline, listing.status);
  const canEditOrCancel =
    user && (user.id === listing.donorId || user.role === "admin");
  const isApprovedReceiver =
    user?.role === "receiver" &&
    user.organization?.verificationStatus === "approved";

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-700 hover:text-emerald-800"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {feedback && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {actionError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {urgent && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-amber-100 border border-amber-300 text-amber-950 text-sm font-semibold">
          <Clock className="w-5 h-5 shrink-0" />
          <span>
            Urgent: Less than 2 hours remaining before pickup deadline (
            {formatTimeRemaining(listing.pickupDeadline)}).
          </span>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6 items-start">
        {/* Main Details */}
        <div className="md:col-span-2 space-y-5">
          <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${badge.className}`}
                >
                  {badge.label}
                </span>
                <span className="text-xs font-medium text-stone-600">
                  {getCategoryLabel(listing.category)}
                </span>
                {listing.isDemo && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                    Demo data
                  </span>
                )}
              </div>

              {canEditOrCancel && listing.status === "available" && (
                <div className="flex items-center gap-2">
                  <Link
                    href={`/listings/${listing.id}/edit`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold hover:bg-stone-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={handleCancelListing}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-bold text-stone-900">
                {listing.title}
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                Posted by <strong>{listing.donorName}</strong> •{" "}
                {listing.itemName}
              </p>
            </div>

            <p className="text-sm text-stone-700 leading-relaxed">
              {listing.description}
            </p>

            {/* Key Facts Grid */}
            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="text-xs text-stone-600">Remaining Quantity</div>
                <div className="text-xl font-extrabold text-emerald-900">
                  {listing.remainingQuantity} / {listing.quantity}{" "}
                  {listing.unit}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="text-xs text-stone-600">Storage Requirement</div>
                <div className="text-sm font-bold text-stone-900 flex items-center gap-1.5 mt-1">
                  <Thermometer className="w-4 h-4 text-emerald-800" />
                  {getStorageLabel(listing.storageRequirement)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="text-xs text-stone-600">Pickup Deadline</div>
                <div className="text-sm font-bold text-stone-900 mt-0.5">
                  {formatDateTime(listing.pickupDeadline, user?.timezone)}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="text-xs text-stone-600">
                  Prepared / Best-Before
                </div>
                <div className="text-xs font-medium text-stone-800 mt-1">
                  Prepared: {formatDateTime(listing.preparedAt, user?.timezone)}
                  <br />
                  Best before:{" "}
                  {formatDateTime(listing.bestBeforeAt, user?.timezone)}
                </div>
              </div>
            </div>

            {/* Allergens & Dietary */}
            <div className="pt-2 space-y-2">
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-950">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                <div>
                  <strong>Allergens: </strong>
                  {listing.allergenInfoUnknown
                    ? "Allergen information unknown — verify with donor before distribution."
                    : listing.allergens.length > 0
                    ? `Contains ${listing.allergens.join(", ")}`
                    : "No common allergens declared by donor."}
                </div>
              </div>

              {listing.dietaryTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {listing.dietaryTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Pickup Location & Protected Contact */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <h2 className="text-sm font-bold text-stone-900">
                Pickup Location & Instructions
              </h2>
              <div className="flex items-start gap-2 text-sm text-stone-700">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-emerald-800" />
                <span>{listing.pickupAddress}</span>
              </div>
              {listing.pickupInstructions && (
                <p className="text-xs text-stone-600 pl-6">
                  {listing.pickupInstructions}
                </p>
              )}

              {listing.contactRedacted ? (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-600">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    Pickup contact name and phone are revealed after an approved
                    NGO claims this listing.
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>
                    Contact: <strong>{listing.pickupContactName}</strong> —{" "}
                    {listing.pickupContactPhone}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Status Timeline */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
            <h2 className="font-bold text-base">Donation Status Timeline</h2>
            <DonationTimeline
              currentStatus={listing.status}
              history={listing.statusHistory}
              timezone={user?.timezone}
              createdAt={listing.createdAt}
            />
            {listing.statusHistory && listing.statusHistory.length > 0 && (
              <ol className="space-y-3 border-l-2 border-emerald-200 pl-4 pt-2">
                {listing.statusHistory.map((ev) => (
                  <li key={ev.id} className="text-xs">
                    <div className="font-bold text-stone-900 capitalize">
                      {ev.status.replace("_", " ")} — {ev.changedByName}
                    </div>
                    <div className="text-stone-600">{ev.note}</div>
                    <div className="text-stone-400 mt-0.5">
                      {formatDateTime(ev.createdAt, user?.timezone)}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Right Sidebar: Claim & Safety */}
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-4">
            <h2 className="font-bold text-lg">Claim This Donation</h2>

            {!user ? (
              <div className="space-y-3 text-sm text-stone-600">
                <p>
                  Sign in as an approved NGO / receiver organization to claim
                  full or partial quantities.
                </p>
                <Link
                  href="/login"
                  className="block text-center w-full py-3 rounded-xl bg-emerald-800 text-white font-semibold text-sm"
                >
                  Sign In to Claim
                </Link>
              </div>
            ) : user.role !== "receiver" ? (
              <p className="text-xs text-stone-600">
                Signed in as <strong>{user.role}</strong>. Only verified
                receiver organizations (NGOs, shelters, food banks) can claim
                surplus food.
              </p>
            ) : !isApprovedReceiver ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
                <div className="font-bold capitalize">
                  Verification Status:{" "}
                  {user.organization?.verificationStatus ?? "pending"}
                </div>
                <p>
                  Only approved NGOs can claim food.{" "}
                  {user.organization?.verificationStatus === "rejected"
                    ? "Your organization's verification was rejected."
                    : `Your organization (${user.organization?.name}) is awaiting admin approval.`}
                </p>
                <p>
                  To request a review or update documents, contact our admin team
                  at <strong>admin@foodloop.demo</strong> or visit{" "}
                  <Link href="/settings" className="underline font-semibold">
                    Organization Settings
                  </Link>
                  .
                </p>
              </div>
            ) : listing.status !== "available" ||
              listing.remainingQuantity <= 0 ? (
              <p className="text-sm font-medium text-stone-600">
                This listing is currently <strong>{listing.status}</strong> and
                cannot be claimed.
              </p>
            ) : reviewingClaim ? (
              <div className="space-y-3.5">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5 text-stone-800">
                  <div className="font-bold text-emerald-950 text-sm">
                    Review Your Claim
                  </div>
                  <div>
                    <strong>Food:</strong> {listing.title} ({listing.itemName})
                  </div>
                  <div>
                    <strong>Quantity requested:</strong> {claimQty}{" "}
                    {listing.unit}
                  </div>
                  <div>
                    <strong>Pickup address:</strong> {listing.pickupAddress}
                    {listing.pickupInstructions
                      ? ` (${listing.pickupInstructions})`
                      : ""}
                  </div>
                  <div>
                    <strong>Storage:</strong>{" "}
                    {getStorageLabel(listing.storageRequirement)}
                  </div>
                  <div>
                    <strong>Allergens:</strong>{" "}
                    {listing.allergenInfoUnknown
                      ? "Unknown"
                      : listing.allergens.length > 0
                      ? listing.allergens.join(", ")
                      : "None listed"}
                  </div>
                  <div>
                    <strong>Pickup deadline:</strong>{" "}
                    {formatDateTime(listing.pickupDeadline, user?.timezone)}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setReviewingClaim(false)}
                    className="flex-1 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 font-semibold text-sm hover:bg-stone-50"
                  >
                    Go Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleClaim}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm disabled:opacity-60"
                  >
                    {submitting ? "Confirming..." : "Confirm Claim"}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActionError("");
                  const qtyNum = Number(claimQty);
                  if (
                    Number.isNaN(qtyNum) ||
                    qtyNum <= 0 ||
                    qtyNum > listing.remainingQuantity
                  ) {
                    setActionError(
                      `Please enter a quantity between 0.5 and ${listing.remainingQuantity} ${listing.unit}.`
                    );
                    return;
                  }
                  setReviewingClaim(true);
                }}
                className="space-y-3.5"
              >
                <div>
                  <label
                    className="block text-xs font-semibold mb-1"
                    htmlFor="claimQty"
                  >
                    Quantity to Claim (max {listing.remainingQuantity}{" "}
                    {listing.unit})
                  </label>
                  <input
                    id="claimQty"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max={listing.remainingQuantity}
                    required
                    value={claimQty}
                    onChange={(e) => setClaimQty(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needsVolunteer}
                    onChange={(e) => setNeedsVolunteer(e.target.checked)}
                    className="mt-0.5 rounded"
                  />
                  <span>Request a volunteer driver for pickup & delivery</span>
                </label>

                <div>
                  <label
                    className="block text-xs font-semibold mb-1"
                    htmlFor="claimNotes"
                  >
                    Pickup Notes (Optional)
                  </label>
                  <textarea
                    id="claimNotes"
                    rows={2}
                    value={claimNotes}
                    onChange={(e) => setClaimNotes(e.target.value)}
                    placeholder="ETA or vehicle details..."
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm"
                >
                  Review Claim
                </button>
              </form>
            )}
          </div>

          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-xs text-amber-950 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="w-4 h-4 text-amber-700" />
              Safety Disclaimer
            </div>
            <p className="leading-relaxed">
              Share a Meal does not certify food as safe. Inspect temperature,
              packaging, and allergens at pickup.
            </p>
          </div>

          {user && (
            <div className="bg-white rounded-2xl border border-stone-200 p-4">
              {!reportOpen ? (
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-rose-700"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report safety or listing issue
                </button>
              ) : (
                <form onSubmit={handleReport} className="space-y-2">
                  <textarea
                    required
                    minLength={5}
                    rows={2}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Describe the safety or policy concern..."
                    className="w-full rounded-lg border border-stone-300 p-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold"
                    >
                      Submit Report
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
