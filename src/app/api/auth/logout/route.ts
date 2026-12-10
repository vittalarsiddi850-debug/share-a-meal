import { NextResponse } from "next/server";
import { logoutUser } from "@/lib/server/backend";

export async function POST() {
  await logoutUser();
  return NextResponse.json({ ok: true });
}
