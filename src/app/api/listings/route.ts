import { NextRequest, NextResponse } from "next/server";
import {
  createListing,
  getSessionUser,
  listListings,
} from "@/lib/server/backend";
import { listingSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const viewer = await getSessionUser();
  const sp = req.nextUrl.searchParams;

  const listings = await listListings(viewer, {
    search: sp.get("search") ?? undefined,
    category: sp.get("category") ?? undefined,
    dietary: sp.get("dietary") ?? undefined,
    excludeAllergen: sp.get("excludeAllergen") ?? undefined,
    storage: sp.get("storage") ?? undefined,
    status: sp.get("status") ?? undefined,
    maxDistanceKm: sp.get("maxDistanceKm")
      ? Number(sp.get("maxDistanceKm"))
      : undefined,
    minQuantity: sp.get("minQuantity")
      ? Number(sp.get("minQuantity"))
      : undefined,
    sort:
      (sp.get("sort") as "nearest" | "newest" | "expiring_soonest") ??
      "expiring_soonest",
    donorId: sp.get("donorId") ?? undefined,
  });

  return NextResponse.json({ listings });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (user.role !== "donor" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Only donor accounts can publish food listings" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = listingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid listing fields",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const res = await createListing(user, {
      title: data.title,
      itemName: data.itemName,
      category: data.category,
      description: data.description,
      photoUrl: data.photoUrl || undefined,
      dietaryTags: data.dietaryTags,
      allergens: data.allergenInfoUnknown ? [] : data.allergens,
      allergenInfoUnknown: data.allergenInfoUnknown,
      quantity: data.quantity,
      unit: data.unit,
      preparedAt: new Date(data.preparedAt).toISOString(),
      storageRequirement: data.storageRequirement,
      bestBeforeAt: data.bestBeforeAt
        ? new Date(data.bestBeforeAt).toISOString()
        : null,
      pickupDeadline: new Date(data.pickupDeadline).toISOString(),
      pickupWindowStart: data.pickupWindowStart
        ? new Date(data.pickupWindowStart).toISOString()
        : null,
      pickupWindowEnd: data.pickupWindowEnd
        ? new Date(data.pickupWindowEnd).toISOString()
        : null,
      pickupAddress: data.pickupAddress,
      pickupInstructions: data.pickupInstructions || undefined,
      pickupContactName: data.pickupContactName,
      pickupContactPhone: data.pickupContactPhone,
      lat: data.lat ?? user.lat ?? 37.7749,
      lng: data.lng ?? user.lng ?? -122.4194,
      safetyConfirmed: true,
    });

    if (res.error || !res.listing) {
      return NextResponse.json(
        { error: res.error ?? "Failed to create listing" },
        { status: 400 }
      );
    }

    return NextResponse.json({ listing: res.listing }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create listing" },
      { status: 500 }
    );
  }
}
