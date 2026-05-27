import { prisma } from "@/lib/db/prisma";

export async function listChatsForUser(userId: string) {
  return prisma.chat.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, model: true, updatedAt: true },
  });
}

export async function getChatWithMessages(chatId: string, userId: string) {
  return prisma.chat.findFirst({
    where: { id: chatId, userId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { attachments: true },
      },
    },
  });
}

export async function createChat(
  userId: string,
  model: string,
  title = "New chat",
) {
  return prisma.chat.create({
    data: { userId, model, title },
  });
}

export async function deleteChat(chatId: string, userId: string) {
  return prisma.chat.deleteMany({ where: { id: chatId, userId } });
}

export async function renameChat(
  chatId: string,
  userId: string,
  title: string,
) {
  return prisma.chat.updateMany({
    where: { id: chatId, userId },
    data: { title },
  });
}
