import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/config";
import { streamChat } from "@/lib/ai/router";
import { getModelMeta } from "@/lib/ai/discover";
import { encodeSSE, sseHeaders } from "@/lib/ai/streaming";
import { createChat, getChatWithMessages } from "@/lib/db/queries/chats";
import { addMessage } from "@/lib/db/queries/messages";
import { prisma } from "@/lib/db/prisma";
import type { Attachment } from "@/lib/ai/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  chatId: z.string().optional(),
  model: z.string(),
  message: z.string().max(20_000),
  systemPrompt: z.string().optional(),
  attachmentIds: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await req.json().catch(() => null);
  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const {
    chatId: incomingChatId,
    model,
    message,
    systemPrompt,
    attachmentIds = [],
  } = parsed.data;

  if (!message.trim() && attachmentIds.length === 0) {
    return NextResponse.json(
      { error: "Message or attachment required" },
      { status: 400 },
    );
  }

  const info = await getModelMeta(model);
  if (!info) {
    return NextResponse.json(
      { error: `Unknown model: ${model}. Pick one from the dropdown.` },
      { status: 400 },
    );
  }

  // Validate attachment ownership
  const ownedAttachments = attachmentIds.length
    ? await prisma.attachment.findMany({
        where: { id: { in: attachmentIds }, userId: session.user.id },
      })
    : [];
  if (ownedAttachments.length !== attachmentIds.length) {
    return NextResponse.json(
      { error: "One or more attachments are invalid" },
      { status: 400 },
    );
  }

  const hasImage = ownedAttachments.some((a) => a.kind === "image");
  if (hasImage && !info.supportsVision) {
    return NextResponse.json(
      {
        error: `${info.label} doesn't support images. Pick a model marked with an eye icon.`,
      },
      { status: 400 },
    );
  }

  // Resolve or create chat
  let chat;
  if (incomingChatId) {
    chat = await getChatWithMessages(incomingChatId, session.user.id);
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
  } else {
    chat = {
      ...(await createChat(
        session.user.id,
        model,
        deriveTitle(message, ownedAttachments),
      )),
      messages: [],
    };
  }

  // Persist user message + link attachments
  await addMessage({
    chatId: chat.id,
    role: "user",
    content: message,
    attachmentIds,
  });

  // Build history for the provider (history is already loaded with attachments)
  const history = [
    ...chat.messages.map((m) => ({
      role: m.role as "user" | "assistant" | "system",
      content: m.content,
      attachments: ((m as unknown as { attachments?: Attachment[] }).attachments ??
        []) as Attachment[],
    })),
    {
      role: "user" as const,
      content: message,
      attachments: ownedAttachments.map((a) => ({
        id: a.id,
        kind: a.kind as "image" | "file",
        filename: a.filename,
        mimeType: a.mimeType,
        url: a.url,
        size: a.size,
      })),
    },
  ];

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let assistant = "";
      const ac = new AbortController();
      req.signal.addEventListener("abort", () => ac.abort());

      try {
        const iter = streamChat(
          { model, messages: history, systemPrompt },
          ac.signal,
        );

        for await (const token of iter) {
          assistant += token;
          controller.enqueue(encodeSSE({ type: "token", value: token }));
        }

        const saved = await addMessage({
          chatId: chat.id,
          role: "assistant",
          content: assistant,
          model,
        });

        await prisma.chat.update({
          where: { id: chat.id },
          data: { model },
        });

        controller.enqueue(
          encodeSSE({ type: "done", chatId: chat.id, messageId: saved.id }),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown streaming error";
        controller.enqueue(encodeSSE({ type: "error", message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: sseHeaders() });
}

function deriveTitle(
  firstMessage: string,
  attachments: { filename: string }[],
): string {
  const text = firstMessage.trim();
  if (text) {
    const t = text.slice(0, 60);
    return t.length === text.length ? t : `${t}…`;
  }
  if (attachments.length > 0) return attachments[0].filename;
  return "New chat";
}
