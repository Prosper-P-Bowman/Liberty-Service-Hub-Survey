import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSessionUser, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { passwordSchema } from "@/lib/validations";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currentPassword: z.string().optional(),
  newPassword: passwordSchema.optional(),
});

export async function PATCH(req: Request) {
  const session = await getSessionUser();
  if (!session) return json({ error: "Unauthorized" }, 401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { name, currentPassword, newPassword } = parsed.data;

  const data: { name?: string; passwordHash?: string; sessionVersion?: { increment: number } } = {};
  if (name) data.name = name;
  if (newPassword) {
    const user = await prisma.user.findUnique({ where: { id: session.id } });
    if (!user || !currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return json({ error: { currentPassword: ["Current password is incorrect"] } }, 400);
    }
    data.passwordHash = await bcrypt.hash(newPassword, 12);
    data.sessionVersion = { increment: 1 };
  }
  if (Object.keys(data).length === 0) return json({ error: "Nothing to update" }, 400);
  await prisma.user.update({ where: { id: session.id }, data });
  return json({ ok: true });
}
