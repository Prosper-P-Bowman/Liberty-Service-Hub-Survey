import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { SurveyBuilder } from "@/components/builder/survey-builder";
import { authOptions } from "@/lib/auth";
import { getT, titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Create survey");

export default async function NewSurveyPage() {
  const { t } = await getT();
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "CREATOR") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Create survey")}</h1>
      <SurveyBuilder />
    </div>
  );
}
