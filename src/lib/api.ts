import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

/** Returns the signed-in creator, or an error response to return directly. */
export async function requireCreator() {
  const user = await getSessionUser();
  if (!user) return { error: json({ error: "Unauthorized" }, 401) } as const;
  if (user.role !== "CREATOR") return { error: json({ error: "Forbidden" }, 403) } as const;
  return { user } as const;
}

/** Loads a survey only if it belongs to the creator (prevents cross-tenant access). */
export function findOwnedSurvey(id: string, creatorId: string) {
  return prisma.survey.findFirst({ where: { id, creatorId } });
}

export function appUrl() {
  return (process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
