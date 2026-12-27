import { Prisma } from "@prisma/client";
import { findOwnedSurvey, json, requireCreator } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { updateSurveySchema } from "@/lib/survey-schemas";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const params = await ctx.params;
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;

  const survey = await prisma.survey.findFirst({
    where: { id: params.id, creatorId: auth.user.id },
    include: { questions: { orderBy: { order: "asc" } }, _count: { select: { responses: true } } },
  });
  if (!survey) return json({ error: "Not found" }, 404);
  return json({ survey });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const params = await ctx.params;
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;
  const existing = await findOwnedSurvey(params.id, auth.user.id);
  if (!existing) return json({ error: "Not found" }, 404);

  const parsed = updateSurveySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const { questions, ...data } = parsed.data;

  if (data.status === "ACTIVE") {
    const count = questions?.length ?? (await prisma.question.count({ where: { surveyId: existing.id } }));
    if (count === 0) return json({ error: "Add at least one question before activating" }, 400);
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (questions) {
        // Replacing questions would cascade-delete collected answers, so it's blocked once responses exist.
        const responses = await tx.response.count({ where: { surveyId: existing.id } });
        if (responses > 0) throw new Error("HAS_RESPONSES");
        await tx.question.deleteMany({ where: { surveyId: existing.id } });
        await tx.question.createMany({
          data: questions.map((q, order) => ({
            surveyId: existing.id,
            order,
            type: q.type,
            text: q.text,
            required: q.required,
            options: q.type === "TEXT" ? Prisma.DbNull : (q.options as Prisma.InputJsonValue),
          })),
        });
      }
      await tx.survey.update({ where: { id: existing.id }, data });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "HAS_RESPONSES") {
      return json({ error: "Questions can't be changed after responses have been collected" }, 409);
    }
    throw e;
  }
  return json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const params = await ctx.params;
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;
  const res = await prisma.survey.deleteMany({ where: { id: params.id, creatorId: auth.user.id } });
  if (res.count === 0) return json({ error: "Not found" }, 404);
  return json({ ok: true });
}
