"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ModelSelector } from "@/components/chat/model-selector";
import { MessageBubble, type DisplayMessage } from "@/components/chat/message-bubble";
import { MessageInput } from "@/components/chat/message-input";
import { EmptyState } from "@/components/chat/empty-state";
import { DEFAULT_MODEL } from "@/lib/ai/discover";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ModelInfo } from "@/lib/ai/types";

type InitialChat = {
  id: string;
  title: string;
  model: string;
  messages: DisplayMessage[];
};

function friendlyError(raw: string): string {
  // Quota / rate limit
  if (/429|quota|rate.?limit/i.test(raw)) {
    return "This model hit its rate limit. Wait a moment, or pick another model from the dropdown.";
  }
  // Payment required (OpenRouter no credit)
  if (/402|payment|insufficient|credit/i.test(raw)) {
    return "This model needs paid credits. Pick a model marked free (no price next to it).";
  }
  // 404 — model retired
  if (/404|no endpoints|not found/i.test(raw)) {
    return "This model is no longer available at the provider. Pick a different one.";
  }
  // Network / API key
  if (/api[_ ]?key|unauthorized|401/i.test(raw)) {
    return "API key issue — check your .env file and restart the dev server.";
  }
  return raw;
}

export function ChatWindow({ initialChat }: { initialChat?: InitialChat }) {
  const router = useRouter();
  const qc = useQueryClient();

  const [chatId, setChatId] = useState<string | undefined>(initialChat?.id);
  const [model, setModel] = useState(initialChat?.model ?? DEFAULT_MODEL);
  const [messages, setMessages] = useState<DisplayMessage[]>(
    initialChat?.messages ?? [],
  );
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: modelsData } = useQuery({
    queryKey: ["models"],
    queryFn: async () => {
      const res = await fetch("/api/models");
      if (!res.ok) throw new Error("Failed to load models");
      return (await res.json()) as {
        models: (ModelInfo & { available: boolean })[];
      };
    },
    staleTime: 60_000,
  });

  const currentModel = useMemo(
    () => modelsData?.models.find((m) => m.id === model),
    [modelsData, model],
  );
  const supportsVision = currentModel?.supportsVision ?? true;

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streamingContent]);

  async function handleSubmit(attachmentIds: string[]) {
    const text = input.trim();
    if ((!text && attachmentIds.length === 0) || streaming) return;

    const userMsg: DisplayMessage = { role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setStreaming(true);
    setStreamingContent("");

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, model, message: text, attachmentIds }),
        signal: ac.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let resolvedChatId = chatId;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const json = line.slice(5).trim();
          if (!json) continue;
          const event = JSON.parse(json);

          if (event.type === "token") {
            accumulated += event.value;
            setStreamingContent(accumulated);
          } else if (event.type === "done") {
            resolvedChatId = event.chatId;
            setMessages((m) => [
              ...m,
              { role: "assistant", content: accumulated, model },
            ]);
            setStreamingContent("");
          } else if (event.type === "error") {
            throw new Error(event.message);
          }
        }
      }

      if (!chatId && resolvedChatId) {
        setChatId(resolvedChatId);
        await qc.invalidateQueries({ queryKey: ["chats"] });
        router.replace(`/chat/${resolvedChatId}`);
      } else {
        await qc.invalidateQueries({ queryKey: ["chats"] });
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        if (streamingContent) {
          setMessages((m) => [
            ...m,
            { role: "assistant", content: streamingContent, model },
          ]);
        }
      } else {
        const friendly = friendlyError((err as Error).message);
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: `⚠️ ${friendly}`,
            model,
          },
        ]);
      }
      setStreamingContent("");
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  return (
    <div className="flex flex-col h-full">
      <header className="border-b px-4 py-3 flex items-center justify-between gap-4 backdrop-blur bg-background/70 sticky top-0 z-10">
        <h1 className="font-semibold truncate">
          {initialChat?.title ?? "New chat"}
        </h1>
        <ModelSelector value={model} onChange={setModel} />
      </header>

      <ScrollArea className="flex-1">
        <div ref={scrollRef} className="max-w-3xl mx-auto py-4">
          {messages.length === 0 && !streaming ? (
            <EmptyState onPick={(prompt) => setInput(prompt)} />
          ) : (
            <>
              {messages.map((m, i) => (
                <MessageBubble key={i} message={m} />
              ))}
              {streaming && (
                <MessageBubble
                  message={{
                    role: "assistant",
                    content: streamingContent,
                    model,
                  }}
                  streaming
                />
              )}
            </>
          )}
        </div>
      </ScrollArea>

      <MessageInput
        value={input}
        onChange={setInput}
        onSubmit={handleSubmit}
        onStop={handleStop}
        streaming={streaming}
        supportsVision={supportsVision}
      />
    </div>
  );
}
