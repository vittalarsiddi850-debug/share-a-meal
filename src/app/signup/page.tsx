"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  const initialRole = searchParams.get("role");
  const [role, setRole] = useState<"donor" | "receiver" | "volunteer">(
    initialRole === "receiver" || initialRole === "volunteer"
      ? initialRole
      : "donor"
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("San Francisco");

  // Donor
  const [donorType, setDonorType] = useState("restaurant");
  const [pickupAddress, setPickupAddress] = useState("");

  // Receiver (NGO)
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("ngo");
  const [orgAddress, setOrgAddress] = useState("");
  const [orgRegistrationNumber, setOrgRegistrationNumber] = useState("");
  const [verificationDocName, setVerificationDocName] = useState("");

  // Volunteer
  const [volunteerVehicle, setVolunteerVehicle] = useState("");
  const [volunteerArea, setVolunteerArea] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          fullName,
          phone,
          role,
          city,
          donorType: role === "donor" ? donorType : undefined,
          pickupAddress: role === "donor" ? pickupAddress : undefined,
          orgName: role === "receiver" ? orgName : undefined,
          orgType: role === "receiver" ? orgType : undefined,
          orgAddress: role === "receiver" ? orgAddress : undefined,
          orgRegistrationNumber:
            role === "receiver" ? orgRegistrationNumber : undefined,
          verificationDocName:
            role === "receiver" ? verificationDocName : undefined,
          volunteerVehicle: role === "volunteer" ? volunteerVehicle : undefined,
          volunteerArea: role === "volunteer" ? volunteerArea : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create account");
        return;
      }
      await refreshUser();
      router.push("/dashboard");
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Create your Share a Meal account
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Select your role to complete onboarding.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Role Selection */}
          <div>
            <span className="block text-sm font-semibold mb-2">I am joining as *</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "donor", label: "Food Donor" },
                { id: "receiver", label: "NGO / Receiver" },
                { id: "volunteer", label: "Volunteer" },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    setRole(r.id as "donor" | "receiver" | "volunteer")
                  }
                  className={`py-3 px-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                    role === r.id
                      ? "bg-emerald-800 text-white border-emerald-800"
                      : "bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="fullName">
                {role === "donor" ? "Business / Donor Name *" : "Contact Full Name *"}
              </label>
              <input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="phone">
                Phone Number *
              </label>
              <input
                id="phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="email">
                Email *
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="password">
                Password (min 6 chars) *
              </label>
              <input
                id="password"
                type="password"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="city">
              City *
            </label>
            <input
              id="city"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {role === "donor" && (
            <div className="pt-4 border-t border-stone-200 space-y-4">
              <h2 className="font-bold text-base">Donor Profile</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="donorType">
                    Donor Type *
                  </label>
                  <select
                    id="donorType"
                    value={donorType}
                    onChange={(e) => setDonorType(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="restaurant">Restaurant</option>
                    <option value="caterer">Caterer</option>
                    <option value="grocery_store">Grocery Store</option>
                    <option value="household">Household</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="pickupAddress">
                    Default Pickup Address *
                  </label>
                  <input
                    id="pickupAddress"
                    required
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {role === "receiver" && (
            <div className="pt-4 border-t border-stone-200 space-y-4">
              <h2 className="font-bold text-base">
                Organization Verification Details
              </h2>
              <p className="text-xs text-stone-600">
                Receiver accounts require admin approval before claiming food.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="orgName">
                    Organization Name *
                  </label>
                  <input
                    id="orgName"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="orgType">
                    Organization Type *
                  </label>
                  <select
                    id="orgType"
                    value={orgType}
                    onChange={(e) => setOrgType(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    <option value="ngo">NGO / Non-profit</option>
                    <option value="shelter">Shelter</option>
                    <option value="food_bank">Food Bank</option>
                    <option value="community_kitchen">Community Kitchen</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1" htmlFor="orgAddress">
                  Organization Drop-off Address *
                </label>
                <input
                  id="orgAddress"
                  required
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="regNum">
                    Registration / Tax ID *
                  </label>
                  <input
                    id="regNum"
                    required
                    value={orgRegistrationNumber}
                    onChange={(e) => setOrgRegistrationNumber(e.target.value)}
                    placeholder="e.g., 501c3-CA-12345"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="docFile">
                    Verification Document (PDF/Image)
                  </label>
                  <input
                    id="docFile"
                    type="file"
                    onChange={(e) =>
                      setVerificationDocName(e.target.files?.[0]?.name ?? "")
                    }
                    className="w-full text-xs text-stone-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-stone-100 file:font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {role === "volunteer" && (
            <div className="pt-4 border-t border-stone-200 space-y-4">
              <h2 className="font-bold text-base">Volunteer Profile</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="vehicle">
                    Vehicle Type
                  </label>
                  <input
                    id="vehicle"
                    value={volunteerVehicle}
                    onChange={(e) => setVolunteerVehicle(e.target.value)}
                    placeholder="e.g., Hatchback, Cargo Van, Bike"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1" htmlFor="area">
                    Preferred Service Area
                  </label>
                  <input
                    id="area"
                    value={volunteerArea}
                    onChange={(e) => setVolunteerArea(e.target.value)}
                    placeholder="e.g., Downtown, Mission"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-sm disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm text-stone-600 text-center">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-emerald-800 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <SignupFormContent />
    </Suspense>
  );
}
