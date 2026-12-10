import { NextResponse } from "next/server";
import {
  acceptTask,
  getSessionUser,
  listTasks,
} from "@/lib/server/backend";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (user.role !== "volunteer" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Volunteer or admin role required" },
      { status: 403 }
    );
  }
  return NextResponse.json({ tasks: await listTasks(user) });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await req.json();
  const taskId = String(body?.taskId ?? "");
  if (!taskId) {
    return NextResponse.json({ error: "taskId is required" }, { status: 400 });
  }

  const res = await acceptTask(taskId, user);
  if (res.error || !res.task) {
    return NextResponse.json(
      { error: res.error ?? "Unable to accept task" },
      { status: res.status ?? 400 }
    );
  }
  return NextResponse.json({ task: res.task });
}
