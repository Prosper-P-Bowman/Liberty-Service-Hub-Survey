import Link from "next/link";
import Image from "next/image";
import { BarChart3, Users, QrCode, Share2 } from "lucide-react";
import { getServerSession } from "next-auth";
import { LanguageSelect } from "@/components/language-select";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { authOptions } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { getT } from "@/lib/i18n/server";

export default async function Home() {
  const { t } = await getT();
  const FEATURES = [
    { icon: Share2, title: t("Share anywhere"), text: t("Unique links, QR codes and email invitations for every survey.") },
    { icon: BarChart3, title: t("Instant analytics"), text: t("Response counts, completion rates and one-click CSV export.") },
    { icon: Users, title: t("Built for your audience"), text: t("Students, founders and researchers can gather structured feedback from customers, peers and communities.") },
    { icon: QrCode, title: t("Distraction-free"), text: t("A clean step-by-step experience that works on any device.") },
  ];
  const session = await getServerSession(authOptions);
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2 font-semibold text-primary">
          <span aria-hidden className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#092d63]">
            <Image src="/Logo/688152232_122133523731049789_7352197572083966313_n.jpg" alt="" fill sizes="48px" className="object-contain p-1" />
          </span>
          <span>Liberty Service Hub Survey</span>
        </span>
        <nav aria-label={t("Main")} className="flex items-center gap-2">
          <LanguageSelect className="hidden sm:block" />
          <ThemeToggle />
          {session ? (
            <Link href="/dashboard" className={buttonVariants()}>{t("Go to dashboard")}</Link>
          ) : (
            <>
              <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }))}>{t("Log in")}</Link>
              <Link href="/register" className={buttonVariants()}>{t("Get started")}</Link>
            </>
          )}
        </nav>
      </header>
      <main id="main">
        <section className="auth-bg text-white">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
            <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">{t("Professional surveys for students and entrepreneurs.")}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">
              {t("Students, businesses, entrepreneurs and researchers use Liberty Service Hub Survey to ask better questions and hear from their customers.")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-md bg-teal-400 px-6 py-3 font-semibold text-slate-900 hover:bg-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{t("Create your first survey")}</Link>
              <Link href="/login" className="rounded-md border border-white/60 px-6 py-3 font-semibold hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{t("Log in")}</Link>
            </div>
          </div>
        </section>
        <section aria-labelledby="features" className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="features" className="mb-8 text-2xl font-semibold">{t("Everything you need to gather input")}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-lg border bg-card p-5">
                <Icon className="mb-3 h-6 w-6 text-primary" aria-hidden />
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} Liberty Service Hub</footer>
    </div>
  );
}
