import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  HeartHandshake,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import { getImpact } from "@/lib/server/backend";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const metrics = await getImpact();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-12">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-6 sm:p-12 shadow-lg">
        <div className="max-w-2xl space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-semibold">
            <Sprout className="w-4 h-4" />
            Surplus Food Rescue Network
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Rescue surplus food before it goes to waste.
          </h1>
          <p className="text-base sm:text-lg text-emerald-100 leading-relaxed">
            Share a Meal connects restaurants, grocers, caterers, and households
            with verified NGOs and community kitchens—making food donations fast,
            traceable, and safe.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/listings/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base shadow-sm"
            >
              Donate food
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/discover"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-base"
            >
              Find food
            </Link>
          </div>
        </div>
      </section>

      {/* Impact Metrics */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-stone-900">
            {metrics.includesDemoData ? "Sample Platform Impact" : "Platform Impact"}
          </h2>
          {metrics.includesDemoData && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
              Demo data — sample figures, not live platform activity
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-900">
              {metrics.mealsRescued}
            </div>
            <div className="text-xs sm:text-sm font-medium text-stone-600 mt-1">
              Meals / servings rescued
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-900">
              {metrics.kgRescued} kg
            </div>
            <div className="text-xs sm:text-sm font-medium text-stone-600 mt-1">
              Food weight rescued
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-900">
              {metrics.completedDonations}
            </div>
            <div className="text-xs sm:text-sm font-medium text-stone-600 mt-1">
              Completed donations
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-orange-700">
              ~{metrics.estimatedCo2AvoidedKg} kg
            </div>
            <div className="text-xs sm:text-sm font-medium text-stone-600 mt-1">
              Est. CO₂e avoided*
            </div>
          </div>
        </div>
        <p className="text-xs text-stone-500">
          *Metrics are computed from actual delivered donations. Estimated CO₂e
          avoided uses a standard 2.5 kg CO₂e per 1 kg of food waste prevented.
        </p>
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-stone-900">How Share a Meal Works</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg">1. Post Surplus Quickly</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Donors list food quantities, storage temperature, allergens, and a
              strict pickup deadline in under two minutes.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg">2. Verified NGOs Claim</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Admin-approved NGOs, shelters, and food banks claim full or
              partial quantities atomically—no double-booking.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg">3. Track Pickup & Delivery</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Receivers or volunteer drivers mark Picked Up and Delivered with
              live timestamps and full audit history.
            </p>
          </div>
        </div>
      </section>

      {/* Food Safety Guidance */}
      <section className="bg-amber-50 rounded-3xl border border-amber-200 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-amber-950">
          <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0" />
          <h2 className="text-xl font-bold">Food-Safety Guidance</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm text-stone-800">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <p>
              <strong>Temperature control:</strong> Keep hot foods at or above
              60°C and chilled foods at or below 4°C until handoff.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <p>
              <strong>Clear allergen disclosure:</strong> List all known
              allergens or mark allergen information as unknown so receivers can
              assess risk.
            </p>
          </div>
        </div>
        <p className="text-xs text-stone-700 pt-2 border-t border-amber-200">
          <strong>Important notice:</strong> Share a Meal is a coordination platform
          and does not inspect, test, or certify food as safe. Donors and
          receiver organizations are responsible for complying with local food
          safety and donation laws.
        </p>
      </section>

      {/* CTA */}
      <section className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-900 font-bold text-lg">
            <HeartHandshake className="w-5 h-5" />
            Ready to join or explore?
          </div>
          <p className="text-sm text-stone-600">
            Create an account or try our interactive Demo Mode for any role.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl border border-stone-300 font-semibold text-sm hover:bg-stone-50"
          >
            Try Demo Mode
          </Link>
          <Link
            href="/signup"
            className="px-5 py-2.5 rounded-xl bg-emerald-800 text-white font-semibold text-sm hover:bg-emerald-900"
          >
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
}
