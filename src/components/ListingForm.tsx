"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import {
  COMMON_ALLERGENS,
  DIETARY_TAGS,
  FOOD_CATEGORIES,
  QUANTITY_UNITS,
  STORAGE_REQUIREMENTS,
  type FoodListing,
} from "@/types/foodloop";
import { useAuth } from "./AuthProvider";

function toLocalDatetimeInput(iso?: string | null, offsetHours = 0): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + offsetHours * 3600000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ListingForm({
  existingListing,
}: {
  existingListing?: FoodListing;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const isEdit = Boolean(existingListing);

  const [title, setTitle] = useState(existingListing?.title ?? "");
  const [itemName, setItemName] = useState(existingListing?.itemName ?? "");
  const [category, setCategory] = useState(
    existingListing?.category ?? "cooked_meals"
  );
  const [description, setDescription] = useState(
    existingListing?.description ?? ""
  );
  const [photoUrl, setPhotoUrl] = useState(existingListing?.photoUrl ?? "");
  const [dietaryTags, setDietaryTags] = useState<string[]>(
    existingListing?.dietaryTags ?? []
  );
  const [allergens, setAllergens] = useState<string[]>(
    existingListing?.allergens ?? []
  );
  const [noCommonAllergens, setNoCommonAllergens] = useState(
    Boolean(
      existingListing &&
        !existingListing.allergenInfoUnknown &&
        existingListing.allergens.length === 0
    )
  );
  const [allergenInfoUnknown, setAllergenInfoUnknown] = useState(
    existingListing?.allergenInfoUnknown ?? false
  );
  const [quantity, setQuantity] = useState(
    existingListing ? String(existingListing.quantity) : "20"
  );
  const [unit, setUnit] = useState(existingListing?.unit ?? "servings");
  const [preparedAt, setPreparedAt] = useState(
    toLocalDatetimeInput(existingListing?.preparedAt, -1)
  );
  const [storageRequirement, setStorageRequirement] = useState(
    existingListing?.storageRequirement ?? "hot"
  );
  const [bestBeforeAt, setBestBeforeAt] = useState(
    existingListing?.bestBeforeAt
      ? toLocalDatetimeInput(existingListing.bestBeforeAt)
      : toLocalDatetimeInput(undefined, 5)
  );
  const [pickupDeadline, setPickupDeadline] = useState(
    existingListing?.pickupDeadline
      ? toLocalDatetimeInput(existingListing.pickupDeadline)
      : toLocalDatetimeInput(undefined, 3)
  );
  const [pickupAddress, setPickupAddress] = useState(
    existingListing?.pickupAddress ?? user?.pickupAddress ?? ""
  );
  const [pickupInstructions, setPickupInstructions] = useState(
    existingListing?.pickupInstructions ?? ""
  );
  const [pickupContactName, setPickupContactName] = useState(
    existingListing?.pickupContactName ?? user?.fullName ?? ""
  );
  const [pickupContactPhone, setPickupContactPhone] = useState(
    existingListing?.pickupContactPhone ?? user?.phone ?? ""
  );
  const [safetyConfirmed, setSafetyConfirmed] = useState(
    existingListing?.safetyConfirmed ?? false
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const toggleItem = (
    val: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      bestBeforeAt &&
      new Date(pickupDeadline).getTime() > new Date(bestBeforeAt).getTime()
    ) {
      setError(
        "Pickup deadline cannot be later than the food's stated best-before / safe-use time."
      );
      return;
    }

    if (
      !allergenInfoUnknown &&
      !noCommonAllergens &&
      allergens.length === 0
    ) {
      setError(
        "Please select at least one allergen, check 'No common allergens', or select 'Allergen information unknown'."
      );
      return;
    }

    if (!safetyConfirmed) {
      setError(
        "Please confirm that the food-safety and handling details are accurate."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        itemName,
        category,
        description,
        photoUrl: photoUrl || undefined,
        dietaryTags,
        allergens: allergenInfoUnknown ? [] : allergens,
        allergenInfoUnknown,
        quantity: Number(quantity),
        unit,
        preparedAt,
        storageRequirement,
        bestBeforeAt: bestBeforeAt || null,
        pickupDeadline,
        pickupAddress,
        pickupInstructions,
        pickupContactName,
        pickupContactPhone,
        safetyConfirmed: true,
      };

      const res = await fetch(
        isEdit ? `/api/listings/${existingListing!.id}` : "/api/listings",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save listing");
        return;
      }

      setSuccess(
        isEdit ? "Listing updated successfully!" : "Listing published!"
      );
      router.push(`/listings/${data.listing.id}`);
      router.refresh();
    } catch {
      setError("Network error while saving listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Section 1: Food Information */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-stone-900">1. Food Information</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="title">
              Listing Title *
            </label>
            <input
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Surplus Vegetable Pasta Trays"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="itemName"
            >
              Item Name *
            </label>
            <input
              id="itemName"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Penne Arrabbiata"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="category"
            >
              Category *
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as FoodListing["category"])
              }
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
            >
              {FOOD_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="quantity"
            >
              Quantity *
            </label>
            <input
              id="quantity"
              type="number"
              step="0.5"
              min="0.5"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="unit">
              Unit *
            </label>
            <select
              id="unit"
              value={unit}
              onChange={(e) =>
                setUnit(e.target.value as FoodListing["unit"])
              }
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white"
            >
              {QUANTITY_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            className="block text-sm font-semibold mb-1"
            htmlFor="description"
          >
            Description & Packaging *
          </label>
          <textarea
            id="description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe how the food is packaged, portioned, and any handling notes..."
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor="photoUrl">
            Optional Photo URL
          </label>
          <input
            id="photoUrl"
            type="url"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <span className="block text-sm font-semibold mb-2">Dietary Tags</span>
          <div className="flex flex-wrap gap-2">
            {DIETARY_TAGS.map((tag) => {
              const active = dietaryTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleItem(tag, dietaryTags, setDietaryTags)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? "bg-emerald-800 text-white border-emerald-800"
                      : "bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-stone-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-sm font-semibold">
              Allergen Information (Required) *
            </span>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noCommonAllergens}
                  onChange={(e) => {
                    setNoCommonAllergens(e.target.checked);
                    if (e.target.checked) {
                      setAllergenInfoUnknown(false);
                      setAllergens([]);
                    }
                  }}
                  className="rounded"
                />
                No common allergens
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-orange-900 bg-orange-50 px-3 py-1.5 rounded-lg border border-orange-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allergenInfoUnknown}
                  onChange={(e) => {
                    setAllergenInfoUnknown(e.target.checked);
                    if (e.target.checked) {
                      setNoCommonAllergens(false);
                      setAllergens([]);
                    }
                  }}
                  className="rounded"
                />
                Allergen information unknown
              </label>
            </div>
          </div>

          {!allergenInfoUnknown && !noCommonAllergens && (
            <div className="flex flex-wrap gap-2">
              {COMMON_ALLERGENS.map((allergen) => {
                const active = allergens.includes(allergen);
                return (
                  <button
                    key={allergen}
                    type="button"
                    onClick={() =>
                      toggleItem(allergen, allergens, setAllergens)
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      active
                        ? "bg-rose-700 text-white border-rose-700"
                        : "bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100"
                    }`}
                  >
                    {allergen}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Safety & Timing */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-stone-900">
          2. Food Safety & Timing
        </h2>

        <div>
          <span className="block text-sm font-semibold mb-2">
            Storage Requirement *
          </span>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {STORAGE_REQUIREMENTS.map((s) => (
              <label
                key={s.value}
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                  storageRequirement === s.value
                    ? "border-emerald-700 bg-emerald-50/70"
                    : "border-stone-200 hover:bg-stone-50"
                }`}
              >
                <input
                  type="radio"
                  name="storageRequirement"
                  value={s.value}
                  checked={storageRequirement === s.value}
                  onChange={() => setStorageRequirement(s.value)}
                  className="mt-1"
                />
                <div>
                  <div className="text-sm font-semibold">{s.label}</div>
                  <div className="text-xs text-stone-600">{s.hint}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="preparedAt"
            >
              Prepared / Collected At *
            </label>
            <input
              id="preparedAt"
              type="datetime-local"
              required
              value={preparedAt}
              onChange={(e) => setPreparedAt(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="bestBeforeAt"
            >
              Best-Before / Safe-Use Time
            </label>
            <input
              id="bestBeforeAt"
              type="datetime-local"
              value={bestBeforeAt}
              onChange={(e) => setBestBeforeAt(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="pickupDeadline"
            >
              Pickup Deadline *
            </label>
            <input
              id="pickupDeadline"
              type="datetime-local"
              required
              value={pickupDeadline}
              onChange={(e) => setPickupDeadline(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Pickup Location & Contact */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-stone-900">
          3. Pickup Location & Contact
        </h2>
        <p className="text-xs text-stone-600">
          Pickup contact name and phone are hidden from public view and shared
          only with the assigned NGO claimant or volunteer.
        </p>

        <div>
          <label
            className="block text-sm font-semibold mb-1"
            htmlFor="pickupAddress"
          >
            Pickup Address *
          </label>
          <input
            id="pickupAddress"
            required
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            placeholder="Street address, city, postal code"
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label
            className="block text-sm font-semibold mb-1"
            htmlFor="pickupInstructions"
          >
            Pickup Instructions (Optional)
          </label>
          <input
            id="pickupInstructions"
            value={pickupInstructions}
            onChange={(e) => setPickupInstructions(e.target.value)}
            placeholder="e.g., Ring loading dock bell, bring insulated bags"
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="pickupContactName"
            >
              Pickup Contact Name *
            </label>
            <input
              id="pickupContactName"
              required
              value={pickupContactName}
              onChange={(e) => setPickupContactName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              className="block text-sm font-semibold mb-1"
              htmlFor="pickupContactPhone"
            >
              Pickup Contact Phone *
            </label>
            <input
              id="pickupContactPhone"
              required
              value={pickupContactPhone}
              onChange={(e) => setPickupContactPhone(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Safety Confirmation */}
      <section className="bg-amber-50 rounded-2xl border border-amber-300 p-5 space-y-3">
        <div className="flex items-start gap-2.5 text-amber-950">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div className="text-xs leading-relaxed">
            <strong>Food-Safety Guidance:</strong> Only donate food that has
            been stored at safe temperatures, kept in clean food-grade
            containers, and not served to guests. Share a Meal coordinates
            donations and does not inspect or certify food as safe.
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-sm font-medium text-stone-900 cursor-pointer">
          <input
            type="checkbox"
            checked={safetyConfirmed}
            onChange={(e) => setSafetyConfirmed(e.target.checked)}
            className="mt-1 rounded"
          />
          <span>
            I confirm that the food-safety, storage, timing, and allergen
            information above is accurate to the best of my knowledge.
          </span>
        </label>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-3 rounded-xl border border-stone-300 bg-white text-sm font-semibold hover:bg-stone-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-900 disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : isEdit
            ? "Save Changes"
            : "Publish Food Listing"}
        </button>
      </div>
    </form>
  );
}
