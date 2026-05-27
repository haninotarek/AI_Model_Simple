import { prisma } from "@/lib/db/prisma";
import bcrypt from "bcryptjs";

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email: email.toLowerCase() } });
}

export async function createUserWithPassword(
  email: string,
  password: string,
  name?: string,
) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      name: name ?? email.split("@")[0],
    },
  });
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}
