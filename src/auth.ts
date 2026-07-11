import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  providers: [
    Credentials({
      name: "Email + Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });

        if (!user?.passwordHash) {
          return null;
        }

        const ok = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!ok) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          apiToken: user.apiToken,
        };
      },
    }),
    Google({
      // NextAuth builds the callback URL from the current app origin:
      // local dev: http://localhost:3000/api/auth/callback/google
      // production: https://<your-production-domain>/api/auth/callback/google
      // Add the production callback URI in Google Cloud Console OAuth client settings after deploy,
      // or Google sign-in will fail with a redirect_uri_mismatch error.
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) {
          return false;
        }

        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
        });

        if (!existing) {
          await prisma.user.create({
            data: {
              email: user.email.toLowerCase(),
              name: user.name ?? null,
            },
          });
        }
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.apiToken = user.apiToken;
      }

      if (token.email && !token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
        });

        if (dbUser) {
          token.id = dbUser.id;
          token.apiToken = dbUser.apiToken;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.apiToken = (token.apiToken as string) ?? "";
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isPublic =
        pathname === "/login" ||
        pathname === "/signup" ||
        pathname.startsWith("/api/auth") ||
        pathname.startsWith("/api/capture") ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/favicon");

      if (isPublic) {
        return true;
      }

      return !!auth?.user;
    },
  },
});
