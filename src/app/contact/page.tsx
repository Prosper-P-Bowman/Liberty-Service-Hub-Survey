import { ContactForm } from "@/components/dashboard/contact-form";
import { titleFor } from "@/lib/i18n/server";

import { getT } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Contact Us");

export default async function PublicContactPage() {
  const { t } = await getT();
  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Contact Us")}</h1>
      <ContactForm name="" email="" />
    </main>
  );
}
