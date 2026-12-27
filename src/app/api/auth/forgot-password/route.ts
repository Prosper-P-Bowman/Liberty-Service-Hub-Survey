import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { appUrl } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validations";

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function POST(req: Request) {
  if (!(await rateLimit(`forgot:${clientIp(req)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  const parsed = forgotPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid email" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    try {
      await sendMail({
        to: user.email,
        subject: "Reset your Liberty Service Hub Survey password",
        text: `Use this link to reset your password (valid for 1 hour):\n${appUrl()}/reset-password?token=${token}\n\nIf you didn't request this, ignore this email.`,
      });
    } catch (e) {
      console.error("Failed to send reset email", e);
    }
  }
  // Same response either way to avoid account enumeration
  return NextResponse.json({ ok: true });
}
