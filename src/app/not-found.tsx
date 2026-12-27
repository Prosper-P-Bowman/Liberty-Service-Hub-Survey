import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main id="main" className="grid min-h-screen place-items-center px-4 text-center">
      <div className="space-y-4">
        <p className="text-6xl font-extrabold text-primary">404</p>
        <h1 className="text-2xl font-semibold">{t("Page not found")}</h1>
        <p className="text-muted-foreground">{t("The page you're looking for doesn't exist or was moved.")}</p>
        <Link href="/" className={buttonVariants()}>{t("Back to home")}</Link>
      </div>
    </main>
  );
}
