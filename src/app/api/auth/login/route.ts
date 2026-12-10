import { NextResponse } from "next/server";
import {
  getDemoAccountsList,
  isDemoBackendOnly,
  loginWithDemoAccount,
  loginWithEmailPassword,
} from "@/lib/server/backend";
import { loginSchema } from "@/lib/validation";

export async function GET() {
  return NextResponse.json({
    demoAccounts: getDemoAccountsList(),
    demoModeEnabled: isDemoBackendOnly(),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body?.demoAccountId) {
      const res = await loginWithDemoAccount(String(body.demoAccountId));
      if (res.error || !res.user) {
        return NextResponse.json(
          { error: res.error ?? "Demo account not found" },
          { status: 400 }
        );
      }
      return NextResponse.json({ user: res.user });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const res = await loginWithEmailPassword(
      parsed.data.email,
      parsed.data.password
    );
    if (res.error || !res.user) {
      return NextResponse.json(
        { error: res.error ?? "Invalid email or password" },
        { status: 401 }
      );
    }

    return NextResponse.json({ user: res.user });
  } catch {
    return NextResponse.json(
      { error: "Unable to process login request" },
      { status: 500 }
    );
  }
}
