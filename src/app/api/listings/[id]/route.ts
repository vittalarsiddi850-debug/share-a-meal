import { NextResponse } from "next/server";
import {
  cancelOrRemoveListing,
  getListingById,
  getSessionUser,
  reportListing,
  updateListing,
} from "@/lib/server/backend";
import { listingSchema } from "@/lib/validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const viewer = await getSessionUser();
  const listing = await getListingById(id, viewer);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json({ listing });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const body = await req.json();
    const parsed = listingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid listing fields" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const res = await updateListing(id, user, {
      title: d.title,
      itemName: d.itemName,
      category: d.category,
      description: d.description,
      photoUrl: d.photoUrl || undefined,
      dietaryTags: d.dietaryTags,
      allergens: d.allergenInfoUnknown ? [] : d.allergens,
      allergenInfoUnknown: d.allergenInfoUnknown,
      quantity: d.quantity,
      unit: d.unit,
      preparedAt: new Date(d.preparedAt).toISOString(),
      storageRequirement: d.storageRequirement,
      bestBeforeAt: d.bestBeforeAt ? new Date(d.bestBeforeAt).toISOString() : null,
      pickupDeadline: new Date(d.pickupDeadline).toISOString(),
      pickupAddress: d.pickupAddress,
      pickupInstructions: d.pickupInstructions,
      pickupContactName: d.pickupContactName,
      pickupContactPhone: d.pickupContactPhone,
    });

    if (res.error) {
      return NextResponse.json(
        { error: res.error },
        { status: res.status ?? 400 }
      );
    }
    return NextResponse.json({ listing: res.listing });
  } catch {
    return NextResponse.json(
      { error: "Failed to update listing" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await context.params;
  let reason = "";
  let mode: "cancelled" | "removed" = "cancelled";
  try {
    const body = await req.json();
    if (body?.reason) reason = String(body.reason);
    if (body?.mode === "removed") mode = "removed";
  } catch {
    // Optional body
  }

  const res = await cancelOrRemoveListing(id, user, mode, reason);
  if (res.error) {
    return NextResponse.json(
      { error: res.error },
      { status: res.status ?? 400 }
    );
  }
  return NextResponse.json({ listing: res.listing });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();
  const reason = String(body?.reason ?? "").trim();
  if (reason.length < 5) {
    return NextResponse.json(
      { error: "Please provide a reason for reporting this listing" },
      { status: 400 }
    );
  }

  const report = await reportListing(id, user, reason);
  if (!report) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json({ report }, { status: 201 });
}
