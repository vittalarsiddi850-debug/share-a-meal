import { NextResponse } from "next/server";
import { signupUser } from "@/lib/server/backend";
import { signupSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation error",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await signupUser(parsed.data);
    if (result.needsEmailConfirmation) {
      return NextResponse.json(
        {
          needsEmailConfirmation: true,
          message: result.error,
        },
        { status: 201 }
      );
    }

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Registration failed" },
        { status: 409 }
      );
    }

    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to register account" },
      { status: 500 }
    );
  }
}
