import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { getServerSession } from "next-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarList, TrendChart } from "@/components/dashboard/charts";
import { SurveyArt } from "@/components/dashboard/survey-art";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BCP47 } from "@/lib/i18n";
import { getT, titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Dashboard");
export const dynamic = "force-dynamic";

const STATUS_STYLE = {
  ACTIVE: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  DRAFT: "bg-secondary text-muted-foreground",
  CLOSED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
} as const;

export default async function DashboardPage() {
  const { t, tn, locale } = await getT();
  const session = (await getServerSession(authOptions))!;
  const { id, name, role } = session.user;
  const isCreator = role === "CREATOR";

  const [surveys, taken] = await Promise.all([
    isCreator
      ? prisma.survey.findMany({
          where: { creatorId: id },
          orderBy: { createdAt: "desc" },
          take: 60,
          select: {
            id: true, title: true, description: true, status: true,
            _count: { select: { responses: true, questions: true } },
          },
        })
      : [],
    isCreator
      ? []
      : prisma.response.findMany({
          where: { respondentId: id },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: { id: true, createdAt: true, survey: { select: { title: true } } },
        }),
  ]);

  const DAYS = 14;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (DAYS - 1));
  const recent = isCreator
    ? await prisma.response.findMany({ where: { survey: { creatorId: id }, createdAt: { gte: since } }, select: { createdAt: true } })
    : [];
  const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const counts = new Map<string, number>();
  recent.forEach((r) => counts.set(dayKey(r.createdAt), (counts.get(dayKey(r.createdAt)) ?? 0) + 1));
  const trend = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    return { label: d.toLocaleDateString(BCP47[locale], { month: "short", day: "numeric" }), value: counts.get(dayKey(d)) ?? 0 };
  });
  const perSurvey = [...surveys]
    .sort((a, b) => b._count.responses - a._count.responses)
    .slice(0, 5)
    .map((s) => ({ label: s.title, value: s._count.responses }));

  const active = surveys.filter((s) => s.status === "ACTIVE");
  const others = surveys.filter((s) => s.status !== "ACTIVE");

  const card = (s: (typeof surveys)[number]) => (
    <li key={s.id}>
      <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
        <SurveyArt seed={s.id} className="h-28 w-full" />
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg">{s.title}</CardTitle>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[s.status]}`}>
              {t(s.status === "ACTIVE" ? "Active" : s.status === "DRAFT" ? "Draft" : "Closed")}
            </span>
          </div>
          <CardDescription className="line-clamp-2">{s.description || t("No description")}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto space-y-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Users className="h-4 w-4" aria-hidden /> {tn("{n} response", "{n} responses", s._count.responses)}</span>
            <span>{tn("{n} question", "{n} questions", s._count.questions)}</span>
          </div>
          <div className="flex justify-end">
            <Button size="sm" variant="outline" asChild><Link href={`/dashboard/surveys/${s.id}`}>{t("View")}</Link></Button>
          </div>
        </CardContent>
      </Card>
    </li>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{t("Hello {name}!", { name: name?.split(" ")[0] ?? t("there") })}</h1>
        {isCreator && (
          <Button asChild>
            <Link href="/dashboard/surveys/new"><Plus className="h-4 w-4" aria-hidden /> {t("Create Survey")}</Link>
          </Button>
        )}
      </div>

      {isCreator ? (
        <>
          <section aria-labelledby="analytics-h" className="grid gap-4 lg:grid-cols-3">
            <h2 id="analytics-h" className="sr-only">{t("Analytics")}</h2>
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle className="text-lg">{t("Responses, last {n} days", { n: DAYS })}</CardTitle></CardHeader>
              <CardContent><TrendChart data={trend} title={t("Responses per day")} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-lg">{t("Top surveys")}</CardTitle></CardHeader>
              <CardContent>
                {perSurvey.length === 0 ? <p className="text-sm text-muted-foreground">{t("No surveys yet.")}</p> : <BarList data={perSurvey} />}
              </CardContent>
            </Card>
          </section>
          <section aria-labelledby="available-surveys" className="space-y-4">
            <h2 id="available-surveys" className="text-xl font-semibold">{t("Active Surveys")}</h2>
            {active.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">{t("No active surveys yet. Create one and set its status to Active.")}</CardContent></Card>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{active.map(card)}</ul>
            )}
          </section>
          {others.length > 0 && (
            <section aria-labelledby="other-surveys" className="space-y-4">
              <h2 id="other-surveys" className="text-xl font-semibold">{t("Drafts & Closed")}</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{others.map(card)}</ul>
            </section>
          )}
        </>
      ) : (
        <section aria-labelledby="taken" className="space-y-4">
          <h2 id="taken" className="text-xl font-semibold">{t("Surveys you've completed")}</h2>
          {taken.length === 0 ? (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">{t("Open a survey link you've been sent to share your feedback.")}</CardContent></Card>
          ) : (
            <ul className="space-y-2">
              {taken.map((r) => (
                <li key={r.id} className="flex justify-between rounded-md border bg-card p-3 text-sm">
                  <span>{r.survey.title}</span><span className="text-muted-foreground">{r.createdAt.toLocaleDateString(BCP47[locale])}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
