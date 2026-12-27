import { z } from "zod";
import { getSessionUser, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  message: z.string().trim().min(10).max(3000),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60 * 1000))) return json({ error: "Too many messages" }, 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const user = await getSessionUser();
  await prisma.contactMessage.create({ data: { ...parsed.data, userId: user?.id } });
  return json({ ok: true }, 201);
}
