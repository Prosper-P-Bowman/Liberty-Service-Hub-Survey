import { clientIp, rateLimit } from "@/lib/rate-limit";
import { json } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const params = await ctx.params;
  if (!(await rateLimit(`start:${clientIp(req)}:${params.slug}`, 5, 60 * 1000))) return json({ ok: true });
  await prisma.survey.updateMany({
    where: { shareableLink: params.slug, status: "ACTIVE" },
    data: { startCount: { increment: 1 } },
  });
  return json({ ok: true });
}
