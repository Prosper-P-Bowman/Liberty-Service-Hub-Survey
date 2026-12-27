"use client";

import { Button } from "@/components/ui/button";
import { useT } from "@/components/i18n-provider";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <main id="main" className="grid min-h-screen place-items-center px-4 text-center">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{t("Something went wrong")}</h1>
        <p className="text-muted-foreground">{t("An unexpected error occurred. Please try again.")}</p>
        <Button onClick={reset}>{t("Try again")}</Button>
      </div>
    </main>
  );
}
