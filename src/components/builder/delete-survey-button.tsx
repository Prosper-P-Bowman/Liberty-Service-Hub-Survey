"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/components/i18n-provider";

export function DeleteSurveyButton({ surveyId }: { surveyId: string }) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function del() {
    if (!confirm(t("Delete this survey and all of its responses? This cannot be undone."))) return;
    setPending(true);
    const res = await fetch(`/api/surveys/${surveyId}`, { method: "DELETE" });
    if (res.ok) {
      toast(t("Survey deleted"));
      router.push("/dashboard");
      router.refresh();
    } else {
      setPending(false);
      toast(t("Could not delete survey"), "error");
    }
  }

  return (
    <Button type="button" variant="destructive" onClick={del} disabled={pending}>
      <Trash2 className="h-4 w-4" aria-hidden /> {t("Delete")}
    </Button>
  );
}
