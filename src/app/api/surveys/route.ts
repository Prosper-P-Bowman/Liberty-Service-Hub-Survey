import { Prisma } from "@prisma/client";
import { json, requireCreator } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { createSurveySchema } from "@/lib/survey-schemas";

export async function GET() {
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;

  const surveys = await prisma.survey.findMany({
    where: { creatorId: auth.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, title: true, description: true, status: true, shareableLink: true,
      createdAt: true, _count: { select: { responses: true, questions: true } },
    },
  });
  return json({ surveys });
}

export async function POST(req: Request) {
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;

  const parsed = createSurveySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const { questions, ...data } = parsed.data;

  const survey = await prisma.survey.create({
    data: {
      ...data,
      creatorId: auth.user.id,
      questions: {
        create: questions.map((q, order) => ({
          order,
          type: q.type,
          text: q.text,
          required: q.required,
          options: q.type === "TEXT" ? Prisma.DbNull : (q.options as Prisma.InputJsonValue),
        })),
      },
    },
    select: { id: true, shareableLink: true },
  });
  return json({ survey }, 201);
}
