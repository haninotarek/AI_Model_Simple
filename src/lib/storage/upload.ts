import { writeFile, mkdir } from "node:fs/promises";
import { join, extname } from "node:path";
import { randomUUID } from "node:crypto";

const PUBLIC_UPLOADS_DIR = join(process.cwd(), "public", "uploads");

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

const ALLOWED_TEXT_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
]);

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export function classifyFile(mimeType: string): "image" | "file" | null {
  if (ALLOWED_IMAGE_TYPES.has(mimeType)) return "image";
  if (ALLOWED_TEXT_TYPES.has(mimeType)) return "file";
  return null;
}

export async function saveUpload(
  userId: string,
  file: File,
): Promise<{
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  absolutePath: string;
  kind: "image" | "file";
}> {
  const kind = classifyFile(file.type);
  if (!kind) {
    throw new Error(`Unsupported file type: ${file.type}`);
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File too large (max ${MAX_FILE_SIZE / 1024 / 1024} MB)`);
  }

  const ext = extname(file.name) || guessExt(file.type);
  const id = randomUUID();
  const userDir = join(PUBLIC_UPLOADS_DIR, userId);
  await mkdir(userDir, { recursive: true });

  const absolutePath = join(userDir, `${id}${ext}`);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absolutePath, buffer);

  return {
    url: `/uploads/${userId}/${id}${ext}`,
    filename: file.name,
    mimeType: file.type,
    size: file.size,
    absolutePath,
    kind,
  };
}

function guessExt(mime: string) {
  if (mime === "image/png") return ".png";
  if (mime === "image/jpeg") return ".jpg";
  if (mime === "image/webp") return ".webp";
  if (mime === "image/gif") return ".gif";
  if (mime === "text/markdown") return ".md";
  if (mime === "text/csv") return ".csv";
  if (mime === "application/json") return ".json";
  return ".bin";
}
