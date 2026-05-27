"use client";

import { useState } from "react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, User, Copy, Check, FileText, Download } from "lucide-react";
import { cn } from "@/lib/utils/helpers";
import type { Attachment } from "@/lib/ai/types";

export type DisplayMessage = {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  model?: string;
  attachments?: Attachment[];
};

export function MessageBubble({
  message,
  streaming,
}: {
  message: DisplayMessage;
  streaming?: boolean;
}) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "group flex gap-3 px-4 py-5 transition-colors",
        isUser ? "bg-background" : "bg-muted/30",
      )}
    >
      <div
        className={cn(
          "shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium ring-1 ring-border",
          isUser ? "bg-primary text-primary-foreground" : "bg-card",
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {isUser ? "You" : "Assistant"}
          </span>
          {message.model && !isUser && (
            <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium">
              {prettyModel(message.model)}
            </span>
          )}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.attachments.map((att) => (
              <AttachmentView key={att.id} attachment={att} />
            ))}
          </div>
        )}

        {(message.content || streaming) && (
          <div className="prose prose-sm dark:prose-invert max-w-none break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{ code: CodeBlock }}
            >
              {message.content || (streaming ? "▍" : "")}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

function AttachmentView({ attachment }: { attachment: Attachment }) {
  if (attachment.kind === "image") {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noreferrer"
        className="relative block h-40 w-40 overflow-hidden rounded-xl border bg-muted hover:opacity-90 transition-opacity"
      >
        <Image
          src={attachment.url}
          alt={attachment.filename}
          fill
          className="object-cover"
          sizes="160px"
        />
      </a>
    );
  }
  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-xs hover:bg-accent transition-colors"
    >
      <FileText className="h-4 w-4 text-muted-foreground" />
      <span className="font-medium">{attachment.filename}</span>
      <Download className="h-3 w-3 text-muted-foreground" />
    </a>
  );
}

function CodeBlock({
  inline,
  className,
  children,
  ...props
}: {
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const text = String(children ?? "").replace(/\n$/, "");

  if (inline) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }

  const lang = /language-(\w+)/.exec(className ?? "")?.[1];

  return (
    <div className="relative my-3 overflow-hidden rounded-lg border bg-muted/50">
      <div className="flex items-center justify-between px-3 py-1.5 text-xs text-muted-foreground border-b">
        <span>{lang ?? "code"}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-1 hover:text-foreground transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-sm">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  );
}

function prettyModel(id: string): string {
  if (id.includes("/")) return id.split("/").pop()!.replace(":free", "");
  return id;
}
