import { NextResponse } from "next/server";
import { getSessionUser, updateClaim } from "@/lib/server/backend";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum(["picked_up", "delivered", "cancelled"]),
});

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
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status transition" },
        { status: 400 }
      );
    }

    const res = await updateClaim({
      claimId: id,
      actor: user,
      nextStatus: parsed.data.status,
    });

    if (res.error || !res.claim) {
      return NextResponse.json(
        { error: res.error ?? "Unable to update claim" },
        { status: res.status ?? 400 }
      );
    }
    return NextResponse.json({ claim: res.claim });
  } catch {
    return NextResponse.json(
      { error: "Failed to update claim status" },
      { status: 500 }
    );
  }
}
