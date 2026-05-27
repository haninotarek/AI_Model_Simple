/**
 * Edge-safe NextAuth config — used by middleware.
 * No database adapter, no bcrypt — just enough to read the session JWT.
 *
 * The full config (with Credentials + Prisma adapter) lives in `./config.ts`
 * and is used by API routes and server components, which run in Node.js.
 */
import type { NextAuthConfig } from "next-auth";

export const edgeAuthConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token?.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};
