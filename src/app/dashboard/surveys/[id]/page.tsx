import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import QRCode from "qrcode";
import { Download, Pencil } from "lucide-react";
import { DeleteSurveyButton } from "@/components/builder/delete-survey-button";
import { SharePanel } from "@/components/builder/share-panel";
import { StatusControl } from "@/components/builder/status-control";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { appUrl } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import type { ScaleOptions } from "@/lib/survey-schemas";

export const dynamic = "force-dynamic";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function Bar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <li className="space-y-1">
      <div className="flex justify-between text-sm"><span>{label}</span><span className="text-muted-foreground">{count} ({pct}%)</span></div>
      <div className="h-2 rounded-full bg-secondary" role="presentation"><div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
    </li>
  );
}

export default async function SurveyDetailPage(ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const { t } = await getT();
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "CREATOR") redirect("/dashboard");

  const survey = await prisma.survey.findFirst({
    where: { id: params.id, creatorId: session.user.id },
    include: { questions: { orderBy: { order: "asc" } }, _count: { select: { responses: true } } },
  });
  if (!survey) notFound();

  const choiceIds = survey.questions.filter((q) => q.type !== "TEXT").map((q) => q.id);
  const textIds = survey.questions.filter((q) => q.type === "TEXT").map((q) => q.id);
  const [valueAnswers, textAnswers] = await Promise.all([
    prisma.answer.findMany({ where: { questionId: { in: choiceIds } }, select: { questionId: true, answerValue: true } }),
    prisma.answer.findMany({
      where: { questionId: { in: textIds } },
      orderBy: { response: { createdAt: "desc" } },
      take: 100,
      select: { questionId: true, answerText: true },
    }),
  ]);

  const total = survey._count.responses;
  const completion = survey.startCount > 0 ? Math.min(100, Math.round((total / survey.startCount) * 100)) : null;
  const link = `${appUrl()}/survey/${survey.shareableLink}`;
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 320 });

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{survey.title}</h1>
          {survey.description && <p className="mt-1 text-muted-foreground">{survey.description}</p>}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <StatusControl surveyId={survey.id} status={survey.status} />
          <Button variant="outline" asChild><Link href={`/dashboard/surveys/${survey.id}/edit`}><Pencil className="h-4 w-4" aria-hidden /> {t("Edit")}</Link></Button>
          <DeleteSurveyButton surveyId={survey.id} />
        </div>
      </div>

      <section aria-labelledby="share-h"><Card>
        <CardHeader><CardTitle as="h2" id="share-h" className="text-lg">{t("Share")}</CardTitle></CardHeader>
        <CardContent><SharePanel surveyId={survey.id} link={link} qr={qr} active={survey.status === "ACTIVE"} /></CardContent>
      </Card></section>

      <section aria-labelledby="analytics-h" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="analytics-h" className="text-xl font-semibold">{t("Analytics")}</h2>
          <Button variant="outline" asChild>
            <a href={`/api/surveys/${survey.id}/export`}><Download className="h-4 w-4" aria-hidden /> {t("Export CSV")}</a>
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label={t("Responses")} value={total} />
          <Stat label={t("Started")} value={survey.startCount} />
          <Stat label={t("Completion rate")} value={completion === null ? "—" : `${completion}%`} />
        </div>

        {survey.questions.map((q, i) => {
          const vals = valueAnswers.filter((a) => a.questionId === q.id).map((a) => a.answerValue);
          return (
            <Card key={q.id}>
              <CardHeader><CardTitle className="text-base font-medium">{i + 1}. {q.text}</CardTitle></CardHeader>
              <CardContent>
                {q.type === "TEXT" ? (
                  <ul className="space-y-2 text-sm">
                    {textAnswers.filter((a) => a.questionId === q.id).slice(0, 20).map((a, k) => (
                      <li key={k} className="rounded-md bg-secondary p-2">{a.answerText}</li>
                    ))}
                    {!textAnswers.some((a) => a.questionId === q.id) && <li className="text-muted-foreground">{t("No responses yet.")}</li>}
                  </ul>
                ) : (() => {
                  const opts: (string | number)[] =
                    q.type === "LINEAR_SCALE"
                      ? Array.from({ length: (q.options as ScaleOptions).max - (q.options as ScaleOptions).min + 1 }, (_, n) => (q.options as ScaleOptions).min + n)
                      : (q.options as string[]);
                  const counts = opts.map((o) => vals.filter((v) => (Array.isArray(v) ? v.includes(o as string) : v === o)).length);
                  const avg = q.type === "LINEAR_SCALE" && vals.length ? (vals as number[]).reduce((s, v) => s + v, 0) / vals.length : null;
                  return (
                    <div className="space-y-3">
                      {avg !== null && <p className="text-sm text-muted-foreground">{t("Average")}: {avg.toFixed(2)}</p>}
                      <ul className="space-y-3">{opts.map((o, k) => <Bar key={String(o)} label={String(o)} count={counts[k]} total={vals.length} />)}</ul>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
