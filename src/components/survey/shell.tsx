"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/components/i18n-provider";

export function SurveyShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="min-h-screen bg-muted px-4 py-6">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border bg-card p-6 shadow-md sm:p-8">
          <div className="mb-6 flex items-start justify-between">
            <span className="flex items-center gap-3 text-xl font-semibold tracking-tight text-[#092d63]">
              <span aria-hidden className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#092d63]">
                <Image src="/Logo/688152232_122133523731049789_7352197572083966313_n.jpg" alt="" fill sizes="56px" className="object-contain p-1" />
              </span>
              Liberty Service Hub
            </span>
            <Link href="/contact" target="_blank" className="inline-block py-1.5 text-xs underline">{t("Need help?")}</Link>
          </div>
          {children}
        </div>
        <p className="mt-4 bg-neutral-600 py-1 text-center text-xs text-white">
          © {new Date().getFullYear()} Liberty Service Hub – {t("All rights reserved.")}
        </p>
      </div>
    </div>
  );
}

export function Notice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <SurveyShell>
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </SurveyShell>
  );
}
