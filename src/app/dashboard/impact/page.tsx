import { getServerSession } from "next-auth";
import { Card, CardContent } from "@/components/ui/card";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getT, titleFor } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titleFor("My Impact");

export default async function ImpactPage() {
  const { t } = await getT();
  const { id, role } = (await getServerSession(authOptions))!.user;
  const stats =
    role === "CREATOR"
      ? await Promise.all([
          prisma.survey.count({ where: { creatorId: id } }),
          prisma.response.count({ where: { survey: { creatorId: id } } }),
          prisma.survey.count({ where: { creatorId: id, status: "ACTIVE" } }),
        ]).then(([s, r, a]) => [[t("Surveys created"), s], [t("Active surveys"), a], [t("Responses collected"), r]] as const)
      : await Promise.all([
          prisma.response.count({ where: { respondentId: id } }),
        ]).then(([r]) => [[t("Surveys completed"), r]] as const);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("My Impact")}</h1>
      <p className="text-muted-foreground">{role === "CREATOR" ? t("See how your surveys are reaching people.") : t("Your voice helps shape better products and services.")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <Card key={label}><CardContent className="p-6"><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-semibold">{value}</p></CardContent></Card>
        ))}
      </div>
    </div>
  );
}
