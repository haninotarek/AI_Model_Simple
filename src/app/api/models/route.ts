import { NextResponse } from "next/server";
import { getAllModels } from "@/lib/ai/discover";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const models = await getAllModels();
  return NextResponse.json({
    models: models.map((m) => ({ ...m, available: true })),
  });
}
