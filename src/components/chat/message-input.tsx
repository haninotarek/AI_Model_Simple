"use client";

import { useRef, useEffect, useState } from "react";
import { Send, Square, Paperclip, ImagePlus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AttachmentChip } from "@/components/chat/attachment-chip";
import type { Attachment } from "@/lib/ai/types";
import { cn } from "@/lib/utils/helpers";

type PendingUpload = {
  tempId: string;
  filename: string;
  kind: "image" | "file";
  uploading: boolean;
  attachment?: Attachment;
  error?: string;
};

export function MessageInput({
  value,
  onChange,
  onSubmit,
  onStop,
  streaming,
  disabled,
  supportsVision = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (attachmentIds: string[]) => void;
  onStop?: () => void;
  streaming: boolean;
  disabled?: boolean;
  supportsVision?: boolean;
}) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [value]);

  // When the user switches to a non-vision model and has images attached,
  // warn them.
  const hasImages = pending.some((p) => p.kind === "image");
  useEffect(() => {
    if (!supportsVision && hasImages) {
      setHint("This model can't read images. Switch to a vision model (look for the eye icon).");
    } else {
      setHint(null);
    }
  }, [supportsVision, hasImages]);

  async function uploadFile(file: File) {
    const tempId = crypto.randomUUID();
    const kind = file.type.startsWith("image/") ? "image" : "file";

    if (kind === "image" && !supportsVision) {
      setHint("Current model doesn't support images — pick a model with the eye icon first.");
      return;
    }

    setPending((prev) => [
      ...prev,
      { tempId, filename: file.name, kind, uploading: true },
    ]);

    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");

      setPending((prev) =>
        prev.map((p) =>
          p.tempId === tempId
            ? { ...p, uploading: false, attachment: json.attachment }
            : p,
        ),
      );
    } catch (err) {
      setPending((prev) =>
        prev.map((p) =>
          p.tempId === tempId
            ? { ...p, uploading: false, error: (err as Error).message }
            : p,
        ),
      );
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach(uploadFile);
  }

  function removePending(tempId: string) {
    setPending((prev) => prev.filter((p) => p.tempId !== tempId));
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  function submit() {
    if (streaming) return;
    const ready = pending.filter((p) => p.attachment).map((p) => p.attachment!);
    const hasContent = value.trim() || ready.length > 0;
    const stillUploading = pending.some((p) => p.uploading);
    if (!hasContent || stillUploading) return;

    // Block submit if user has images but model doesn't support vision
    if (!supportsVision && ready.some((a) => a.kind === "image")) {
      setHint("Remove the images or switch to a vision model first.");
      return;
    }

    onSubmit(ready.map((a) => a.id));
    setPending([]);
  }

  const stillUploading = pending.some((p) => p.uploading);

  return (
    <div
      className={cn(
        "border-t bg-background/80 backdrop-blur p-4 transition-colors",
        dragOver && supportsVision && "bg-accent/40",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <div className="max-w-3xl mx-auto space-y-2">
        {hint && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-3 py-1.5 text-xs animate-in fade-in slide-in-from-bottom-1">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{hint}</span>
          </div>
        )}

        {pending.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pending.map((p) => (
              <AttachmentChip
                key={p.tempId}
                attachment={{
                  filename: p.filename,
                  kind: p.kind,
                  url: p.attachment?.url,
                  size: p.attachment?.size,
                }}
                uploading={p.uploading}
                onRemove={() => removePending(p.tempId)}
              />
            ))}
          </div>
        )}

        <div className="relative flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-ring transition-shadow">
          <div className="flex items-center gap-1 pb-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full"
              onClick={() => imageRef.current?.click()}
              disabled={disabled || !supportsVision}
              title={
                supportsVision
                  ? "Add image"
                  : "Switch to a vision model first (eye icon)"
              }
              aria-label="Add image"
            >
              <ImagePlus className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-full"
              onClick={() => fileRef.current?.click()}
              disabled={disabled}
              title="Add text file"
              aria-label="Add file"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
          </div>

          <Textarea
            ref={taRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything..."
            rows={1}
            className="resize-none min-h-[40px] max-h-[240px] border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 px-1 py-2"
            disabled={disabled}
          />

          {streaming ? (
            <Button
              type="button"
              size="icon"
              variant="destructive"
              className="rounded-full"
              onClick={onStop}
              aria-label="Stop generating"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              className="rounded-full"
              onClick={submit}
              disabled={
                (!value.trim() && pending.filter((p) => p.attachment).length === 0) ||
                stillUploading ||
                disabled
              }
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Enter to send · Shift+Enter for newline · drag &amp; drop files
        </p>

        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".txt,.md,.csv,.json"
          multiple
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={imageRef}
          type="file"
          className="hidden"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
