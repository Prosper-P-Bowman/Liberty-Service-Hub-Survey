import type { NextAuthOptions } from "next-auth";
import { encode as defaultEncode } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { pseudonymousId, securityEvent } from "@/lib/security-events";
import { loginSchema } from "@/lib/validations";

const DAY = 60 * 60 * 24;

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * DAY },
  jwt: {
    // "Remember me" -> 30 day token, otherwise 1 day
    async encode(params) {
      const remember = (params.token as { remember?: boolean } | undefined)?.remember;
      return defaultEncode({ ...params, maxAge: remember ? 30 * DAY : DAY });
    },
  },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember me", type: "text" },
      },
      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
          rememberMe: credentials?.rememberMe === "true",
        });
        if (!parsed.success) return null;

        // Brute-force protection: per account and per client address
        const fwd = req?.headers?.["x-forwarded-for"];
        const hops = (Array.isArray(fwd) ? fwd.join(",") : fwd)?.split(",").map((s: string) => s.trim()).filter(Boolean);
        const trust = process.env.TRUST_PROXY === "true" || process.env.NODE_ENV !== "production";
        const ip = (trust && hops?.[hops.length - 1]) || "unknown";
        if (!(await rateLimit(`login:acct:${parsed.data.email}`, 10, 15 * 60 * 1000))) return null;
        if (!(await rateLimit(`login:ip:${ip}`, 50, 15 * 60 * 1000))) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user) {
          securityEvent("login_failure", { account: pseudonymousId(parsed.data.email), reason: "unknown_account" });
          return null;
        }
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!ok) {
          securityEvent("login_failure", { account: pseudonymousId(parsed.data.email), reason: "bad_password" });
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          sv: user.sessionVersion,
          remember: parsed.data.rememberMe,
        } as never;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: "CREATOR" | "RESPONDENT" }).role;
        token.remember = (user as { remember?: boolean }).remember ?? false;
        token.sv = (user as { sv?: number }).sv ?? 0;
        return token;
      }
      // Re-validate against the DB so reset/changed passwords and deleted users revoke old tokens
      const current = token.id
        ? await prisma.user.findUnique({ where: { id: token.id }, select: { sessionVersion: true, role: true } })
        : null;
      if (!current || current.sessionVersion !== (token.sv ?? 0)) return { revoked: true } as typeof token;
      token.role = current.role;
      return token;
    },
    async session({ session, token }) {
      // An empty session makes getServerSession() return null
      if ((token as { revoked?: boolean }).revoked || !token.id) return {} as typeof session;
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "CREATOR" | "RESPONDENT";
      }
      return session;
    },
  },
};
