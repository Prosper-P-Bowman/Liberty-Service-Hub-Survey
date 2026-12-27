"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav";
import { useT } from "@/components/i18n-provider";

export function Sidebar({ surveyCount }: { surveyCount: number }) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const focusable = () => Array.from(el.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
    focusable()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      if (e.key !== "Tab") return;
      const items = focusable();
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  const nav = (
    <nav aria-label={t("Dashboard")} className="flex flex-1 flex-col gap-1 p-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isActive(href) && "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary"
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          <span className="flex-1">{t(label)}</span>
          {href === "/dashboard" && (
            <span className="rounded bg-primary px-1.5 text-xs text-primary-foreground" aria-label={t("{n} surveys", { n: surveyCount })}>{String(surveyCount).padStart(2, "0")}</span>
          )}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="mt-auto flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <LogOut className="h-4 w-4" aria-hidden />
        {t("Log Out")}
      </button>
    </nav>
  );

  const brand = (
    <Link href="/dashboard" className="flex h-16 items-center gap-2 px-4 font-semibold text-primary">
      <span aria-hidden className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#092d63]">
        <Image src="/Logo/688152232_122133523731049789_7352197572083966313_n.jpg" alt="" fill sizes="48px" className="object-contain p-1" />
      </span>
      <span>Liberty Survey Hub</span>
    </Link>
  );

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="fixed left-3 top-3 z-40 rounded-md border bg-card p-2 lg:hidden"
        aria-label={t("Open navigation")}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </button>

      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
        {brand}
        {nav}
      </aside>

      {open && (
        <div ref={dialog} className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t("Navigation")}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-card shadow-xl">
            <button type="button" aria-label={t("Close navigation")} className="absolute right-2 top-4 rounded-md p-1" onClick={() => { setOpen(false); trigger.current?.focus(); }}>
              <X className="h-5 w-5" />
            </button>
            {brand}
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
