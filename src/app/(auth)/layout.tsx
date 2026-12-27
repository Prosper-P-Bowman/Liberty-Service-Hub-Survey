import Link from "next/link";
import Image from "next/image";
import { LanguageSelect } from "@/components/language-select";
import { getT } from "@/lib/i18n/server";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <div className="auth-bg flex min-h-screen flex-col">
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md overflow-hidden rounded-lg bg-white text-slate-900 shadow-2xl">
          <div className="flex items-center justify-between bg-[#edf3fa] px-6 py-4">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-700">
              <span aria-hidden className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#092d63]">
                <Image src="/Logo/688152232_122133523731049789_7352197572083966313_n.jpg" alt="" fill sizes="48px" className="object-contain p-1" />
              </span>
              <span className="leading-tight">
                Liberty Service Hub
                <span className="block text-[11px] font-normal text-slate-600">{t("Professional survey platform.")}</span>
              </span>
            </Link>
            <LanguageSelect className="!bg-white !text-slate-900" />
          </div>
          <div className="auth-card">{children}</div>
        </div>
      </main>
      <footer className="flex justify-end gap-3 bg-[#061f46] px-6 py-2 text-xs text-white">
        <Link href="/contact" className="inline-block py-1.5 hover:underline">{t("Contact")}</Link>
        <span aria-hidden>|</span>
        <span>© {new Date().getFullYear()} Liberty Service Hub</span>
      </footer>
    </div>
  );
}
