import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { SurveyBuilder } from "@/components/builder/survey-builder";
import { authOptions } from "@/lib/auth";
import { getT, titleFor } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const generateMetadata = () => titleFor("Edit survey");

export default async function EditSurveyPage(ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const { t } = await getT();
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "CREATOR") redirect("/dashboard");

  const survey = await prisma.survey.findFirst({
    where: { id: params.id, creatorId: session.user.id },
    include: { questions: { orderBy: { order: "asc" } }, _count: { select: { responses: true } } },
  });
  if (!survey) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Edit survey")}</h1>
      <SurveyBuilder
        initial={{
          id: survey.id,
          title: survey.title,
          description: survey.description ?? "",
          requireLogin: survey.requireLogin,
          locked: survey._count.responses > 0,
          questions: survey.questions.map((q) => ({ type: q.type, text: q.text, required: q.required, options: q.options })),
        }}
      />
    </div>
  );
}
