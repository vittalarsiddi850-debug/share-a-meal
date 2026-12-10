import { NextResponse } from "next/server";
import { resetPassword } from "@/lib/server/backend";
import { z } from "zod";

const resetSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const res = await resetPassword(parsed.data.email, parsed.data.newPassword);
    return NextResponse.json(res);
  } catch {
    return NextResponse.json(
      { error: "Unable to process password reset" },
      { status: 500 }
    );
  }
}
