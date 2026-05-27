import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { saveUpload } from "@/lib/storage/upload";
import { prisma } from "@/lib/db/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No file provided (form field 'file')" },
      { status: 400 },
    );
  }

  try {
    const saved = await saveUpload(session.user.id, file);
    const attachment = await prisma.attachment.create({
      data: {
        userId: session.user.id,
        kind: saved.kind,
        filename: saved.filename,
        mimeType: saved.mimeType,
        size: saved.size,
        url: saved.url,
      },
    });
    return NextResponse.json({
      attachment: {
        id: attachment.id,
        kind: attachment.kind as "image" | "file",
        filename: attachment.filename,
        mimeType: attachment.mimeType,
        size: attachment.size,
        url: attachment.url,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 },
    );
  }
}
