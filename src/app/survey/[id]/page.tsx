import Link from "next/link";
import { getServerSession } from "next-auth";
import { Notice } from "@/components/survey/shell";
import { SurveyWizard } from "@/components/survey/wizard";
import { authOptions } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import type { QuestionTypeName } from "@/lib/survey-schemas";

export const dynamic = "force-dynamic";
export const generateMetadata = async () => ({ title: `${(await getT()).t("Survey")} | Liberty Service Hub`, robots: { index: false } });

// `id` is the survey's public shareable slug, not its database id
export default async function SurveyPage(ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const { t } = await getT();
  const [survey, session] = await Promise.all([
    prisma.survey.findUnique({
      where: { shareableLink: params.id },
      select: {
        id: true, title: true, description: true, status: true, shareableLink: true, requireLogin: true,
        questions: { orderBy: { order: "asc" }, select: { id: true, type: true, text: true, required: true, options: true } },
      },
    }),
    getServerSession(authOptions),
  ]);

  if (!survey || survey.status === "DRAFT") return <Notice title={t("Survey not found")}>{t("This survey link isn't valid.")}</Notice>;
  if (survey.status === "CLOSED") return <Notice title={t("Survey closed")}>{t("This survey is no longer accepting responses.")}</Notice>;

  if (survey.requireLogin && !session) {
    return (
      <Notice title={t("Sign in required")}>
        <p>{t("This survey is only open to signed-in respondents.")}</p>
        <Link href={`/login?callbackUrl=${encodeURIComponent(`/survey/${survey.shareableLink}`)}`} className="mt-4 inline-block rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">
          {t("Sign in to continue")}
        </Link>
      </Notice>
    );
  }

  if (session) {
    const done = await prisma.response.findFirst({ where: { surveyId: survey.id, respondentId: session.user.id }, select: { id: true } });
    if (done) return <Notice title={t("Already completed")}>{t("You've already responded to this survey. Thank you!")}</Notice>;
  }

  return (
    <SurveyWizard
      survey={{
        slug: survey.shareableLink,
        title: survey.title,
        description: survey.description,
        questions: survey.questions.map((q) => ({ ...q, type: q.type as QuestionTypeName })),
      }}
    />
  );
}
