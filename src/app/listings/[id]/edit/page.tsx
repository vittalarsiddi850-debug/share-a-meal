"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ListingForm } from "@/components/ListingForm";
import type { FoodListing } from "@/types/foodloop";

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [listing, setListing] = useState<FoodListing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/listings/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setListing(d?.listing ?? null))
      .finally(() => setLoading(false));
  }, [id]);

  if (authLoading || loading) {
    return <div className="max-w-3xl mx-auto px-4 py-8 text-sm">Loading...</div>;
  }

  if (!listing) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Listing not found</h1>
        <Link href="/my-listings" className="text-emerald-800 underline text-sm">
          Back to My Listings
        </Link>
      </div>
    );
  }

  if (!user || (user.id !== listing.donorId && user.role !== "admin")) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Access Denied</h1>
        <p className="text-sm text-stone-600">
          Only the listing&apos;s donor or an admin can edit this listing.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <h1 className="text-2xl font-bold text-stone-900">Edit Food Listing</h1>
      <ListingForm existingListing={listing} />
    </div>
  );
}
