import { getT, titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("FAQ");

export default async function FaqPage() {
  const { t } = await getT();
  const FAQS = [
    { q: t("How do I create a survey?"), a: t("Choose Create Survey on your dashboard, add your questions, then set the status to Active to start collecting responses.") },
    { q: t("How do I share a survey?"), a: t("Open the survey and copy its link, download the QR code, or email invitations directly from the Share panel.") },
    { q: t("Do respondents need an account?"), a: t("No. Anyone with the link can respond anonymously. Registered respondents can respond once per survey.") },
    { q: t("Can I edit a survey after it has responses?"), a: t("You can change the title and description, but questions are locked so collected data stays consistent.") },
    { q: t("How do I export my data?"), a: t("Open a survey and choose Export CSV in the Analytics section.") },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Frequently Asked Questions")}</h1>
      {FAQS.map((f) => (
        <details key={f.q} className="group rounded-md border bg-card p-4">
          <summary className="cursor-pointer font-medium">{f.q}</summary>
          <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
