import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ChatProvider, ChatRequest, Attachment } from "@/lib/ai/types";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

let client: GoogleGenerativeAI | null = null;
function getClient() {
  if (!process.env.GOOGLE_AI_API_KEY) {
    throw new Error("GOOGLE_AI_API_KEY is not set");
  }
  if (!client) {
    client = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
  }
  return client;
}

async function attachmentToPart(att: Attachment) {
  // att.url is "/uploads/<userId>/<file>" → resolve under public/
  const relative = att.url.replace(/^\//, "");
  const fullPath = join(process.cwd(), "public", relative);
  const buffer = await readFile(fullPath);

  if (att.kind === "image") {
    return {
      inlineData: {
        mimeType: att.mimeType,
        data: buffer.toString("base64"),
      },
    };
  }
  return {
    text: `\n\n[Attached file: ${att.filename}]\n${buffer.toString("utf-8")}`,
  };
}

export const geminiProvider: ChatProvider = {
  id: "google",

  async *stream(req: ChatRequest, signal?: AbortSignal) {
    const systemMessages = req.messages.filter((m) => m.role === "system");
    const chatMessages = req.messages.filter((m) => m.role !== "system");

    const systemInstruction =
      req.systemPrompt ??
      (systemMessages.length
        ? systemMessages.map((m) => m.content).join("\n\n")
        : undefined);

    const model = getClient().getGenerativeModel({
      model: req.model,
      systemInstruction,
      generationConfig: {
        temperature: req.temperature ?? 0.7,
        maxOutputTokens: req.maxTokens,
      },
    });

    const contents = await Promise.all(
      chatMessages.map(async (m) => {
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
        if (m.content) parts.push({ text: m.content });
        for (const att of m.attachments ?? []) {
          parts.push(await attachmentToPart(att));
        }
        return {
          role: m.role === "assistant" ? "model" : "user",
          parts: parts.length ? parts : [{ text: "" }],
        };
      }),
    );

    const result = await model.generateContentStream({ contents }, { signal });

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) yield text;
    }
  },
};
