import { randomBytes, createHash } from "crypto";
import { cookies } from "next/headers";
import { Prisma } from "@prisma/client";
import { getSessionUser, json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { validateAnswers, type AnswerPayload, type QuestionLike } from "@/lib/survey-schemas";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const params = await ctx.params;
  if (!(await rateLimit(`submit:${clientIp(req)}`, 30, 60 * 1000))) return json({ error: "Too many requests" }, 429);

  const survey = await prisma.survey.findUnique({
    where: { shareableLink: params.slug },
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!survey || survey.status !== "ACTIVE") return json({ error: "This survey is not accepting responses" }, 404);

  const user = await getSessionUser();
  if (survey.requireLogin && !user) return json({ error: "Please sign in to respond" }, 401);

  const body = await req.json().catch(() => null);
  if (!body || typeof body.answers !== "object" || body.answers === null || Array.isArray(body.answers)) {
    return json({ error: "Invalid payload" }, 400);
  }
  const result = validateAnswers(survey.questions as unknown as QuestionLike[], body.answers as AnswerPayload);
  if (!result.ok) return json({ error: "Validation failed", fields: result.errors }, 400);

  const respondentId = user?.id ?? null;
  const marker = `anon_receipt_${survey.id}`;
  let anonymousReceipt: string | null = null;
  if (!respondentId) {
    const receipt = (await cookies()).get(marker)?.value;
    if (receipt) {
      const receiptHash = createHash("sha256").update(receipt).digest("hex");
      const existing = await prisma.anonymousResponseReceipt.findUnique({ where: { receiptHash } });
      if (existing?.surveyId === survey.id) return json({ error: "You have already responded to this survey" }, 409);
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const response = await tx.response.create({ data: { surveyId: survey.id, respondentId } });
      await tx.answer.createMany({
        data: result.answers.map((a) => ({
          responseId: response.id,
          questionId: a.questionId,
          answerText: a.answerText,
          answerValue: a.answerValue as Prisma.InputJsonValue,
        })),
      });
      if (!respondentId) {
        anonymousReceipt = randomBytes(32).toString("base64url");
        const receiptHash = createHash("sha256").update(anonymousReceipt).digest("hex");
        await tx.anonymousResponseReceipt.create({ data: { surveyId: survey.id, receiptHash } });
      }
    });
  } catch (e) {
    // @@unique([surveyId, respondentId]) — registered users may respond once
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return json({ error: "You have already responded to this survey" }, 409);
    }
    throw e;
  }
  const res = json({ ok: true }, 201);
  if (!respondentId && anonymousReceipt) {
    res.cookies.set(marker, anonymousReceipt, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  return res;
}
