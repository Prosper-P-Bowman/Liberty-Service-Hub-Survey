"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/components/i18n-provider";

const STATUSES = ["DRAFT", "ACTIVE", "CLOSED"] as const;
const LABEL = { DRAFT: "Draft", ACTIVE: "Active", CLOSED: "Closed" } as const;

export function StatusControl({ surveyId, status }: { surveyId: string; status: (typeof STATUSES)[number] }) {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function change(next: (typeof STATUSES)[number]) {
    setPending(true);
    setError(null);
    const res = await fetch(`/api/surveys/${surveyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setPending(false);
    if (!res.ok) {
      setError(t("Could not update status"));
      return;
    }
    setValue(next);
    toast(t("Survey is now {status}", { status: t(LABEL[next]) }).toLowerCase());
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <Label htmlFor="survey-status">{t("Status")}</Label>
      <select
        id="survey-status"
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as (typeof STATUSES)[number])}
        className="flex h-10 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {STATUSES.map((s) => <option key={s} value={s}>{t(LABEL[s])}</option>)}
      </select>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
