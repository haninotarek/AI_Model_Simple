"use client";

import Image from "next/image";
import { FileText, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/helpers";
import type { Attachment } from "@/lib/ai/types";

export function AttachmentChip({
  attachment,
  onRemove,
  uploading,
}: {
  attachment: Partial<Attachment> & { filename: string; kind: "image" | "file" };
  onRemove?: () => void;
  uploading?: boolean;
}) {
  const isImage = attachment.kind === "image";

  return (
    <div
      className={cn(
        "group relative flex items-center gap-2 rounded-xl border bg-card pr-2 pl-1 py-1 text-xs shadow-sm",
        "animate-in fade-in slide-in-from-bottom-1 duration-200",
      )}
    >
      {isImage && attachment.url ? (
        <div className="relative h-10 w-10 overflow-hidden rounded-lg">
          <Image
            src={attachment.url}
            alt={attachment.filename}
            fill
            className="object-cover"
            sizes="40px"
          />
        </div>
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          <FileText className="h-4 w-4 text-muted-foreground" />
        </div>
      )}

      <div className="flex flex-col min-w-0 max-w-[160px]">
        <span className="truncate font-medium">{attachment.filename}</span>
        <span className="text-muted-foreground">
          {uploading
            ? "Uploading..."
            : attachment.size
              ? formatBytes(attachment.size)
              : ""}
        </span>
      </div>

      {uploading && (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
      )}

      {onRemove && !uploading && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute -right-1.5 -top-1.5 rounded-full bg-foreground text-background p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Remove attachment"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
