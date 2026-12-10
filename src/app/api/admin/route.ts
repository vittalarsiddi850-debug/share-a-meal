import { NextResponse } from "next/server";
import {
  cancelOrRemoveListing,
  getAdminData,
  getSessionUser,
  reviewOrg,
} from "@/lib/server/backend";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const data = await getAdminData(user);
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (body?.action === "review_org") {
      const res = await reviewOrg(
        String(body.organizationId),
        user,
        body.decision === "approved" ? "approved" : "rejected",
        body.notes ? String(body.notes) : undefined
      );
      if (res.error) {
        return NextResponse.json({ error: res.error }, { status: 404 });
      }
      return NextResponse.json({ organization: res.organization });
    }

    if (body?.action === "remove_listing") {
      const res = await cancelOrRemoveListing(
        String(body.listingId),
        user,
        "removed",
        body.reason ? String(body.reason) : "Removed by platform moderator"
      );
      if (res.error) {
        return NextResponse.json(
          { error: res.error },
          { status: res.status ?? 400 }
        );
      }
      return NextResponse.json({ listing: res.listing });
    }

    return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Failed to process admin action" },
      { status: 500 }
    );
  }
}
