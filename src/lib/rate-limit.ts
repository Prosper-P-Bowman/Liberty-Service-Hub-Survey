import { prisma } from "@/lib/prisma";

/**
 * Fixed-window limiter backed by PostgreSQL, so limits hold across every app instance.
 * Returns true when the request is allowed. Fails open if the database is unreachable.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + (${windowMs} * interval '1 millisecond'))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + (${windowMs} * interval '1 millisecond') ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (Math.random() < 0.01) void prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < now()`.catch(() => {});
    return rows[0].count <= limit;
  } catch (e) {
    console.error("rate limit store unavailable", e);
    return false;
  }
}

/**
 * With TRUST_PROXY=true the app sits behind a proxy that appends the real client address to
 * X-Forwarded-For, so the LAST entry is used (earlier entries are client-controlled and spoofable).
 * Otherwise forwarded headers are ignored in production.
 */
export function clientIp(req: Request): string {
  const trust = process.env.TRUST_PROXY === "true" || process.env.NODE_ENV !== "production";
  if (!trust) return "unknown";
  const hops = req.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return hops?.[hops.length - 1] || req.headers.get("x-real-ip") || "unknown";
}
