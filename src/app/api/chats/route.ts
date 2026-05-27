import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { listChatsForUser } from "@/lib/db/queries/chats";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const chats = await listChatsForUser(session.user.id);
  return NextResponse.json({ chats });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await prisma.chat.deleteMany({
    where: { userId: session.user.id },
  });
  return NextResponse.json({ ok: true, deleted: result.count });
}
