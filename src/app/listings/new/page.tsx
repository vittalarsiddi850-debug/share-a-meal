"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { ListingForm } from "@/components/ListingForm";

export default function NewListingPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-8 text-sm">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="text-2xl font-bold">Sign in to donate food</h1>
        <p className="text-sm text-stone-600">
          Please sign in with a donor account (or try Demo Mode) to post surplus
          food listings.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  if (user.role !== "donor" && user.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Donor Account Required</h1>
        <p className="text-sm text-stone-600">
          You are currently signed in as a <strong>{user.role}</strong>. Only
          donor accounts can create food listings.
        </p>
        <Link
          href="/dashboard"
          className="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-semibold"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Post Surplus Food Listing
        </h1>
        <p className="text-sm text-stone-600">
          Provide accurate storage, allergen, and deadline information so
          verified NGOs can safely claim your donation.
        </p>
      </div>
      <ListingForm />
    </div>
  );
}
