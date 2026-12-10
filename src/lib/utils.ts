import type {
  FoodCategory,
  ListingStatus,
  QuantityUnit,
  StorageRequirement,
} from "@/types/foodloop";

export function calculateDistanceKm(
  lat1?: number | null,
  lng1?: number | null,
  lat2?: number | null,
  lng2?: number | null
): number | null {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(lat1) ||
    Number.isNaN(lng1) ||
    Number.isNaN(lat2) ||
    Number.isNaN(lng2)
  ) {
    return null;
  }

  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function estimateKgFromQuantity(
  quantity: number,
  unit: QuantityUnit
): number {
  const factors: Record<QuantityUnit, number> = {
    kg: 1,
    servings: 0.4,
    meals: 0.45,
    boxes: 5,
    items: 0.5,
  };
  return Math.round(quantity * (factors[unit] ?? 0.4) * 10) / 10;
}

export function estimateMealsFromQuantity(
  quantity: number,
  unit: QuantityUnit
): number {
  const factors: Record<QuantityUnit, number> = {
    servings: 1,
    meals: 1,
    kg: 2.5,
    boxes: 12,
    items: 1,
  };
  return Math.round(quantity * (factors[unit] ?? 1));
}

export const CO2_KG_PER_KG_FOOD = 2.5;

export function getMinutesRemaining(deadlineIso: string): number {
  return Math.floor((new Date(deadlineIso).getTime() - Date.now()) / 60000);
}

export function isAlmostExpired(
  deadlineIso: string,
  status: ListingStatus
): boolean {
  if (status !== "available") return false;
  const mins = getMinutesRemaining(deadlineIso);
  return mins > 0 && mins <= 120;
}

export function formatTimeRemaining(deadlineIso: string): string {
  const mins = getMinutesRemaining(deadlineIso);
  if (mins <= 0) return "Expired";
  if (mins < 60) return `${mins}m left`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    return remMins > 0 ? `${hours}h ${remMins}m left` : `${hours}h left`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h left`;
}

export function formatDateTime(
  iso?: string | null,
  timezone?: string
): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone || undefined,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

export function getCategoryLabel(category: FoodCategory): string {
  const map: Record<FoodCategory, string> = {
    cooked_meals: "Cooked Meals",
    raw_groceries: "Raw Groceries",
    produce: "Fresh Produce",
    bakery: "Bakery & Bread",
    packaged_food: "Packaged Food",
    other: "Other",
  };
  return map[category] ?? category;
}

export function getStorageLabel(storage: StorageRequirement): string {
  const map: Record<StorageRequirement, string> = {
    hot: "Hot (≥ 60°C)",
    chilled: "Chilled (≤ 4°C)",
    frozen: "Frozen (≤ -18°C)",
    room_temperature: "Room Temp",
  };
  return map[storage] ?? storage;
}

export function getStatusBadgeInfo(
  status: ListingStatus | string,
  deadlineIso?: string
): { label: string; className: string } {
  if (status === "available" && deadlineIso && isAlmostExpired(deadlineIso, "available")) {
    return {
      label: "Almost Expired",
      className: "bg-amber-100 text-amber-900 border-amber-300",
    };
  }
  const map: Record<string, { label: string; className: string }> = {
    available: {
      label: "Available",
      className: "bg-emerald-100 text-emerald-900 border-emerald-300",
    },
    claimed: {
      label: "Claimed",
      className: "bg-sky-100 text-sky-900 border-sky-300",
    },
    picked_up: {
      label: "Picked Up",
      className: "bg-indigo-100 text-indigo-900 border-indigo-300",
    },
    delivered: {
      label: "Delivered",
      className: "bg-green-200 text-green-950 border-green-400",
    },
    expired: {
      label: "Expired",
      className: "bg-stone-200 text-stone-700 border-stone-300",
    },
    cancelled: {
      label: "Cancelled",
      className: "bg-rose-100 text-rose-900 border-rose-300",
    },
    removed: {
      label: "Removed",
      className: "bg-red-100 text-red-900 border-red-300",
    },
    open: {
      label: "Open Task",
      className: "bg-amber-100 text-amber-900 border-amber-300",
    },
    accepted: {
      label: "Accepted",
      className: "bg-sky-100 text-sky-900 border-sky-300",
    },
  };
  return (
    map[status] ?? {
      label: status,
      className: "bg-stone-100 text-stone-800 border-stone-300",
    }
  );
}
