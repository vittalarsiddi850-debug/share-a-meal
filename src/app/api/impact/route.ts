import { NextResponse } from "next/server";
import { getImpact, getSessionUser } from "@/lib/server/backend";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope");
  const user = scope === "personal" ? await getSessionUser() : null;
  const metrics = await getImpact(user);
  return NextResponse.json({ metrics });
}
