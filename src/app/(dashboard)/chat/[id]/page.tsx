import { notFound } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { getChatWithMessages } from "@/lib/db/queries/chats";
import { ChatWindow } from "@/components/chat/chat-window";

export default async function ChatPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await auth();
  if (!session?.user?.id) notFound();

  const chat = await getChatWithMessages(params.id, session.user.id);
  if (!chat) notFound();

  return (
    <ChatWindow
      initialChat={{
        id: chat.id,
        title: chat.title,
        model: chat.model,
        messages: chat.messages.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant" | "system",
          content: m.content,
          model: m.model ?? undefined,
          attachments: m.attachments.map((a) => ({
            id: a.id,
            kind: a.kind as "image" | "file",
            filename: a.filename,
            mimeType: a.mimeType,
            url: a.url,
            size: a.size,
          })),
        })),
      }}
    />
  );
}
