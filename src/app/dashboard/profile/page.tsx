import { getServerSession } from "next-auth";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getT, titleFor } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export const generateMetadata = () => titleFor("Profile");

export default async function ProfilePage() {
  const { t } = await getT();
  const session = (await getServerSession(authOptions))!;
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { name: true, email: true, role: true } });
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("Profile")}</h1>
      <ProfileForm {...user} />
    </div>
  );
}
