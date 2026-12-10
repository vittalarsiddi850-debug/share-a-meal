import { NextResponse } from "next/server";
import {
  getSessionUser,
  listNotifications,
  markRead,
} from "@/lib/server/backend";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const notifications = await listNotifications(user.id);
  return NextResponse.json({ notifications });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  let id: string | undefined;
  try {
    const body = await req.json();
    if (body?.id) id = String(body.id);
  } catch {
    // Mark all read
  }
  const notifications = await markRead(user.id, id);
  return NextResponse.json({ notifications });
}
