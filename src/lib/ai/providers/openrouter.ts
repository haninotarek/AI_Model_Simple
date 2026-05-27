import OpenAI from "openai";
import type {
  ChatCompletionMessageParam,
  ChatCompletionContentPart,
} from "openai/resources/chat/completions";
import type { ChatProvider, ChatRequest, Attachment } from "@/lib/ai/types";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

let client: OpenAI | null = null;
function getClient() {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": process.env.NEXTAUTH_URL ?? "http://localhost:3000",
        "X-Title": "AI Hub",
      },
    });
  }
  return client;
}

async function readAttachment(att: Attachment) {
  const relative = att.url.replace(/^\//, "");
  const fullPath = join(process.cwd(), "public", relative);
  return readFile(fullPath);
}

async function buildUserContent(
  text: string,
  attachments: Attachment[] = [],
): Promise<string | ChatCompletionContentPart[]> {
  if (attachments.length === 0) return text;

  const parts: ChatCompletionContentPart[] = [];
  if (text) parts.push({ type: "text", text });

  for (const att of attachments) {
    const buf = await readAttachment(att);
    if (att.kind === "image") {
      const dataUrl = `data:${att.mimeType};base64,${buf.toString("base64")}`;
      parts.push({ type: "image_url", image_url: { url: dataUrl } });
    } else {
      parts.push({
        type: "text",
        text: `\n\n[Attached file: ${att.filename}]\n${buf.toString("utf-8")}`,
      });
    }
  }
  return parts;
}

export const openrouterProvider: ChatProvider = {
  id: "openrouter",

  async *stream(req: ChatRequest, signal?: AbortSignal) {
    const messages: ChatCompletionMessageParam[] = [];

    if (req.systemPrompt) {
      messages.push({ role: "system", content: req.systemPrompt });
    }

    for (const m of req.messages) {
      if (m.role === "user") {
        messages.push({
          role: "user",
          content: await buildUserContent(m.content, m.attachments),
        });
      } else if (m.role === "assistant") {
        messages.push({ role: "assistant", content: m.content });
      } else {
        messages.push({ role: "system", content: m.content });
      }
    }

    const stream = await getClient().chat.completions.create(
      {
        model: req.model,
        messages,
        temperature: req.temperature ?? 0.7,
        max_tokens: req.maxTokens,
        stream: true,
      },
      { signal },
    );

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  },
};
