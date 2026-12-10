import { NextResponse } from "next/server";
import {
  claimListing,
  getSessionUser,
  listClaims,
} from "@/lib/server/backend";
import { claimSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const claims = await listClaims(user);
  return NextResponse.json({ claims });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid claim request" },
        { status: 400 }
      );
    }

    const result = await claimListing({
      listingId: parsed.data.listingId,
      receiver: user,
      quantity: parsed.data.quantity,
      needsVolunteerDelivery: parsed.data.needsVolunteerDelivery,
      notes: parsed.data.notes,
    });

    if (result.error || !result.claim) {
      return NextResponse.json(
        { error: result.error ?? "Unable to claim listing" },
        { status: result.status ?? 409 }
      );
    }

    return NextResponse.json({ claim: result.claim }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to process claim" },
      { status: 500 }
    );
  }
}
