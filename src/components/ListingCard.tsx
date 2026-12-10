"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  MapPin,
  Package,
  Thermometer,
} from "lucide-react";
import type { FoodListing } from "@/types/foodloop";
import {
  formatTimeRemaining,
  getCategoryLabel,
  getStatusBadgeInfo,
  getStorageLabel,
  isAlmostExpired,
} from "@/lib/utils";

export function ListingCard({ listing }: { listing: FoodListing }) {
  const badge = getStatusBadgeInfo(listing.status, listing.pickupDeadline);
  const urgent = isAlmostExpired(listing.pickupDeadline, listing.status);

  return (
    <Link
      href={`/listings/${listing.id}`}
      className={`group block rounded-2xl bg-white border transition-all hover:shadow-md p-4 ${
        urgent ? "border-amber-400 ring-1 ring-amber-200" : "border-stone-200"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
            >
              {badge.label}
            </span>
            <span className="text-xs font-medium text-stone-500">
              {getCategoryLabel(listing.category)}
            </span>
            {listing.isDemo && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                Demo data
              </span>
            )}
          </div>
          <h3 className="font-bold text-base sm:text-lg text-stone-900 group-hover:text-emerald-800 line-clamp-1">
            {listing.title}
          </h3>
          <p className="text-sm text-stone-600 mt-0.5">{listing.donorName}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-lg font-bold text-emerald-900">
            {listing.remainingQuantity} / {listing.quantity}
          </div>
          <div className="text-xs text-stone-500">{listing.unit} left</div>
        </div>
      </div>

      {/* Urgent Safety & Logistics Row */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${
            urgent
              ? "bg-amber-50 text-amber-900 font-semibold"
              : "bg-stone-50 text-stone-700"
          }`}
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {formatTimeRemaining(listing.pickupDeadline)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 text-stone-700">
          <Thermometer className="w-4 h-4 shrink-0 text-emerald-800" />
          <span className="truncate">
            {getStorageLabel(listing.storageRequirement)}
          </span>
        </div>
      </div>

      {/* Allergens & Dietary */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {listing.allergenInfoUnknown ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-orange-50 text-orange-900 border border-orange-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            Allergens unknown
          </span>
        ) : listing.allergens.length > 0 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-rose-50 text-rose-900 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            Contains: {listing.allergens.join(", ")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-900 border border-emerald-200">
            No common allergens listed
          </span>
        )}

        {listing.dietaryTags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="px-2 py-0.5 rounded-md text-xs bg-stone-100 text-stone-700"
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Location & Distance */}
      <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-4 h-4 shrink-0 text-stone-400" />
          <span className="truncate">{listing.pickupAddress}</span>
        </div>
        {listing.distanceKm != null ? (
          <span className="shrink-0 font-semibold text-emerald-800">
            {listing.distanceKm} km
          </span>
        ) : (
          <span className="shrink-0 flex items-center gap-1 text-stone-500">
            <Package className="w-3.5 h-3.5" />
            Details
          </span>
        )}
      </div>
    </Link>
  );
}
