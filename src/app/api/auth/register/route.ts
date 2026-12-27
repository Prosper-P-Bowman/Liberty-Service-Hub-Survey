import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { pseudonymousId, securityEvent } from "@/lib/security-events";
import { registerSchema } from "@/lib/validations";

export async function POST(req: Request) {
  if (!(await rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000))) {
    securityEvent("registration_rate_limited", { ip: pseudonymousId(clientIp(req)) });
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const { name, email, password, role } = parsed.data;

  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) {
    securityEvent("registration_existing_email", { account: pseudonymousId(email) });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await prisma.user.create({ data: { name, email, passwordHash, role } });
  } catch {
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  securityEvent("registration_created", { account: pseudonymousId(email) });
  return NextResponse.json({ ok: true }, { status: 201 });
}
