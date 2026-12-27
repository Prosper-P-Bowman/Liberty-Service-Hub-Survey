import { getServerSession } from "next-auth";
import { ContactForm } from "@/components/dashboard/contact-form";
import { authOptions } from "@/lib/auth";
import { getT, titleFor } from "@/lib/i18n/server";

export const generateMetadata = () => titleFor("Contact Us");

export default async function ContactPage() {
  const { t } = await getT();
  const user = (await getServerSession(authOptions))!.user;
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Contact Us")}</h1>
      <ContactForm name={user.name ?? ""} email={user.email ?? ""} />
    </div>
  );
}
