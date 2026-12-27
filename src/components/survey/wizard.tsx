"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n, useT } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import type { QuestionTypeName, ScaleOptions } from "@/lib/survey-schemas";
import { SurveyShell } from "./shell";

type Q = { id: string; type: QuestionTypeName; text: string; required: boolean; options: unknown };
type Answer = string | number | string[];

export type WizardSurvey = { slug: string; title: string; description: string | null; questions: Q[] };

export function SurveyWizard({ survey }: { survey: WizardSurvey }) {
  const t = useT();
  const { tn } = useI18n();
  const [step, setStep] = useState(-1); // -1 intro, 0..n-1 questions, n done
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const started = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // Move focus to the new screen so keyboard and screen-reader users aren't left on a removed control
  useEffect(() => {
    if (mounted.current) stage.current?.focus();
    mounted.current = true;
  }, [step]);

  const n = survey.questions.length;
  const q = step >= 0 && step < n ? survey.questions[step] : null;
  const done = step === n;

  const set = (id: string, v: Answer) => {
    setError(null);
    setAnswers((a) => ({ ...a, [id]: v }));
  };

  function isEmpty(v: Answer | undefined) {
    return v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
  }

  async function next() {
    if (step === -1) {
      if (!started.current) {
        started.current = true;
        fetch(`/api/public/surveys/${survey.slug}/start`, { method: "POST" }).catch(() => {});
      }
      return setStep(0);
    }
    if (q && q.required && isEmpty(answers[q.id])) return setError(t("Please answer this question to continue."));
    if (step < n - 1) return setStep(step + 1);

    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/public/surveys/${survey.slug}/responses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const known: Record<number, string> = {
        400: t("Some answers are invalid. Please review and try again."),
        404: t("This survey link isn't valid."),
        409: t("You've already responded to this survey. Thank you!"),
        429: t("Too many attempts. Please wait a moment and try again."),
      };
      return setError(known[res.status] ?? t("Could not submit your responses."));
    }
    setStep(n);
  }

  if (done) {
    return (
      <SurveyShell>
        <div role="status" ref={stage} tabIndex={-1} className="outline-none">
          <h1 className="text-xl font-semibold">{t("Thank you!")}</h1>
          <p className="mt-2 text-sm">{t("Your responses have been recorded.")}</p>
        </div>
      </SurveyShell>
    );
  }

  const progress = Math.round(((step + 1) / (n + 1)) * 100);

  return (
    <SurveyShell>
      {step >= 0 && (
        <div className="mb-6">
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>{t("Question {current} of {total}", { current: step + 1, total: n })}</span><span>{progress}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={t("Survey progress")}>
            <div className="h-1.5 rounded-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div ref={stage} tabIndex={-1} className="mb-6 min-h-40 outline-none">
        {step === -1 && (
          <div className="space-y-3">
            <h1 className="text-xl font-semibold">{survey.title}</h1>
            <p className="text-sm">{t("Thank you for responding to our survey invitation.")} {tn("It has {n} question and should only take a few minutes.", "It has {n} questions and should only take a few minutes.", n)}</p>
            {survey.description && <p className="text-sm text-muted-foreground">{survey.description}</p>}
          </div>
        )}

        {q && (
          <fieldset key={q.id} className="space-y-3">
            <legend className="mb-3 text-base">
              {q.text}{" "}
              <span className="text-sm italic text-teal-800">
                {q.type === "RADIO" && t("Select one answer only.")}
                {q.type === "MULTIPLE_CHOICE" && t("Select all that apply.")}
                {!q.required && ` ${t("(Optional)")}`}
              </span>
            </legend>

            {q.type === "RADIO" &&
              (q.options as string[]).map((o) => (
                <label key={o} className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                  <input type="radio" name={q.id} className="h-4 w-4 accent-teal-700" checked={answers[q.id] === o} onChange={() => set(q.id, o)} />
                  {o}
                </label>
              ))}

            {q.type === "MULTIPLE_CHOICE" &&
              (q.options as string[]).map((o) => {
                const cur = (answers[q.id] as string[] | undefined) ?? [];
                return (
                  <label key={o} className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-teal-700"
                      checked={cur.includes(o)}
                      onChange={(e) => set(q.id, e.target.checked ? [...cur, o] : cur.filter((x) => x !== o))}
                    />
                    {o}
                  </label>
                );
              })}

            {q.type === "TEXT" && (
              <textarea
                aria-label={q.text}
                rows={4}
                maxLength={5000}
                className="w-full rounded-md border border-input p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={(answers[q.id] as string | undefined) ?? ""}
                onChange={(e) => set(q.id, e.target.value)}
              />
            )}

            {q.type === "LINEAR_SCALE" && (() => {
              const s = q.options as ScaleOptions;
              const values = Array.from({ length: s.max - s.min + 1 }, (_, i) => s.min + i);
              return (
                <div>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={q.text}>
                    {values.map((v) => (
                      <label key={v} className="cursor-pointer">
                        <input type="radio" name={q.id} className="peer sr-only" checked={answers[q.id] === v} onChange={() => set(q.id, v)} />
                        <span className="grid h-10 w-10 place-items-center rounded-full border text-sm peer-checked:bg-teal-700 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ring">{v}</span>
                      </label>
                    ))}
                  </div>
                  {(s.minLabel || s.maxLabel) && (
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>{s.minLabel}</span><span>{s.maxLabel}</span></div>
                  )}
                </div>
              );
            })()}
          </fieldset>
        )}
      </div>

      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}

      <div className="flex items-center justify-between">
        {step > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setError(null); setStep(step - 1); }}>{t("Back")}</Button>
        ) : <span />}
        <Button type="button" variant="secondary" onClick={next} disabled={submitting}>
          {submitting ? t("Submitting…") : step === n - 1 ? t("Submit") : t("Next")}
        </Button>
      </div>
    </SurveyShell>
  );
}
