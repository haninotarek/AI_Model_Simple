import { prisma } from "@/lib/db/prisma";

export async function addMessage(data: {
  chatId: string;
  role: "user" | "assistant" | "system";
  content: string;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  attachmentIds?: string[];
}) {
  const { attachmentIds, ...rest } = data;
  const msg = await prisma.message.create({ data: rest });

  if (attachmentIds && attachmentIds.length > 0) {
    await prisma.attachment.updateMany({
      where: { id: { in: attachmentIds }, messageId: null },
      data: { messageId: msg.id },
    });
  }

  await prisma.chat.update({
    where: { id: data.chatId },
    data: { updatedAt: new Date() },
  });
  return msg;
}

export async function getMessagesForChat(chatId: string) {
  return prisma.message.findMany({
    where: { chatId },
    orderBy: { createdAt: "asc" },
    include: { attachments: true },
  });
}
