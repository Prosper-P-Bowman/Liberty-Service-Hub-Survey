import { titleFor } from "@/lib/i18n/server";

import { getT } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Roles & Responsibilities");

export default async function RolesPage() {
  const { t } = await getT();
  const ROLES = [
    { name: t("Survey Creator"), items: [t("Design surveys with clear, unbiased questions."), t("Only collect data you need and handle it responsibly."), t("Close surveys when you have enough responses."), t("Be transparent about how responses will be used.")] },
    { name: t("Respondent"), items: [t("Answer honestly and thoughtfully."), t("Respond once per survey."), t("Keep your account details secure."), t("Report misleading or inappropriate surveys via Contact Us.")] },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Roles & Responsibilities")}</h1>
      {ROLES.map((r) => (
        <section key={r.name} className="rounded-lg border bg-card p-6">
          <h2 className="mb-2 text-lg font-semibold">{r.name}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{r.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}
