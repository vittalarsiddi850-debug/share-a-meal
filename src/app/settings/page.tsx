"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function SettingsPage() {
  const { user, loading, refreshUser } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [orgName, setOrgName] = useState("");
  const [orgAddress, setOrgAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setCity(user.city);
      setPickupAddress(user.pickupAddress ?? "");
      setTimezone(user.timezone || "America/Los_Angeles");
      setOrgName(user.organization?.name ?? "");
      setOrgAddress(user.organization?.address ?? "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          city,
          pickupAddress,
          timezone,
          orgName: user?.role === "receiver" ? orgName : undefined,
          orgAddress: user?.role === "receiver" ? orgAddress : undefined,
        }),
      });
      if (res.ok) {
        await refreshUser();
        setSaved(true);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!loading && !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold">Sign in to manage settings</h1>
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
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">
          Profile & Organization Settings
        </h1>
        <p className="text-sm text-stone-600">
          Update your contact details, address, and display timezone.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <CheckCircle2 className="w-5 h-5" />
          <span>Settings saved successfully.</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4"
      >
        <div>
          <label className="block text-sm font-semibold mb-1">Full / Display Name</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Phone</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">City</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {user?.role === "donor" && (
          <div>
            <label className="block text-sm font-semibold mb-1">
              Default Pickup Address
            </label>
            <input
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        )}

        {user?.role === "receiver" && user.organization && (
          <div className="pt-3 border-t border-stone-100 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Organization Details</h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 capitalize">
                Status: {user.organization.verificationStatus}
              </span>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Organization Name
              </label>
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Drop-off Address
              </label>
              <input
                value={orgAddress}
                onChange={(e) => setOrgAddress(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold mb-1">Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="America/Los_Angeles">Pacific Time (America/Los_Angeles)</option>
            <option value="America/New_York">Eastern Time (America/New_York)</option>
            <option value="Europe/London">London (Europe/London)</option>
            <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
