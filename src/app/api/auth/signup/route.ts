import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createUserWithPassword,
  findUserByEmail,
} from "@/lib/db/queries/users";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().optional(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return NextResponse.json(
      { error: "An account with that email already exists" },
      { status: 409 },
    );
  }

  const user = await createUserWithPassword(
    parsed.data.email,
    parsed.data.password,
    parsed.data.name,
  );

  return NextResponse.json({ id: user.id, email: user.email });
}
