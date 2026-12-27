import { findOwnedSurvey, requireCreator } from "@/lib/api";
import { toCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;
  const survey = await findOwnedSurvey(params.id, auth.user.id);
  if (!survey) return new Response("Not found", { status: 404 });

  const [questions, responses] = await Promise.all([
    prisma.question.findMany({ where: { surveyId: survey.id }, orderBy: { order: "asc" } }),
    prisma.response.findMany({
      where: { surveyId: survey.id },
      orderBy: { createdAt: "asc" },
      include: { answers: true, respondent: { select: { email: true } } },
    }),
  ]);

  const rows: unknown[][] = [["Response ID", "Submitted at", "Respondent", ...questions.map((q) => q.text)]];
  for (const r of responses) {
    const byQ = new Map(r.answers.map((a) => [a.questionId, a.answerText ?? ""]));
    rows.push([r.id, r.createdAt.toISOString(), r.respondent?.email ?? "Anonymous", ...questions.map((q) => byQ.get(q.id) ?? "")]);
  }

  const filename = survey.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "survey";
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}-responses.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
