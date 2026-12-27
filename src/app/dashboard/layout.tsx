import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { LanguageSelect } from "@/components/language-select";
import { NotificationBell, type Notice } from "@/components/dashboard/notification-bell";
import { Sidebar } from "@/components/dashboard/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { authOptions } from "@/lib/auth";
import { BCP47 } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getT();
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  const { id, role } = session.user;

  const name = session.user.name ?? "User";
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  const [surveyCount, recent] =
    role === "CREATOR"
      ? await Promise.all([
          prisma.survey.count({ where: { creatorId: id, status: "ACTIVE" } }),
          prisma.response.findMany({
            where: { survey: { creatorId: id } },
            orderBy: { createdAt: "desc" },
            take: 5,
            select: { id: true, createdAt: true, survey: { select: { id: true, title: true } } },
          }),
        ])
      : [0, []];

  const notices: Notice[] = recent.map((r) => ({
    id: r.id,
    text: t("New response to “{title}”", { title: r.survey.title }),
    href: `/dashboard/surveys/${r.survey.id}`,
    when: r.createdAt.toLocaleString(BCP47[locale]),
  }));

  return (
    <div className="flex min-h-screen">
      <Sidebar surveyCount={surveyCount} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-2 border-b bg-card px-4 pl-16 sm:px-8 lg:pl-8">
          <LanguageSelect />
          <NotificationBell notices={notices} />
          <ThemeToggle />
          <span className="ml-2 hidden text-sm text-muted-foreground md:block">{session.user.email}</span>
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground">{initials}</span>
        </header>
        <main id="main" className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
