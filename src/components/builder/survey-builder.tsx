"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QUESTION_TYPES, QUESTION_TYPE_LABELS, type QuestionTypeName, type ScaleOptions } from "@/lib/survey-schemas";
import { useT } from "@/components/i18n-provider";

const questionForm = z
  .object({
    type: z.enum(QUESTION_TYPES),
    text: z.string().trim().min(1, "Question text is required").max(500),
    required: z.boolean(),
    optionsText: z.string(),
    scaleMin: z.coerce.number().int().min(0).max(1),
    scaleMax: z.coerce.number().int().min(2).max(10),
    minLabel: z.string().max(60),
    maxLabel: z.string().max(60),
  })
  .superRefine((q, ctx) => {
    if (q.type === "RADIO" || q.type === "MULTIPLE_CHOICE") {
      const opts = parseOptions(q.optionsText);
      if (opts.length < 2) ctx.addIssue({ code: "custom", path: ["optionsText"], message: "Add at least 2 options (one per line)" });
      else if (new Set(opts).size !== opts.length) ctx.addIssue({ code: "custom", path: ["optionsText"], message: "Options must be unique" });
    }
  });

const formSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  description: z.string().max(1000),
  requireLogin: z.boolean(),
  questions: z.array(questionForm).min(1, "Add at least one question"),
});
type FormIn = z.input<typeof formSchema>;
type FormOut = z.output<typeof formSchema>;

const parseOptions = (t: string) => t.split("\n").map((s) => s.trim()).filter(Boolean);

const blankQuestion = (type: QuestionTypeName = "RADIO"): FormIn["questions"][number] => ({
  type,
  text: "",
  required: true,
  optionsText: type === "RADIO" || type === "MULTIPLE_CHOICE" ? "Option 1\nOption 2" : "",
  scaleMin: 1,
  scaleMax: 5,
  minLabel: "",
  maxLabel: "",
});

export type BuilderInitial = {
  id?: string;
  title: string;
  description: string;
  requireLogin?: boolean;
  locked?: boolean; // responses exist: questions can't change
  questions: { type: QuestionTypeName; text: string; required: boolean; options: unknown }[];
};

function toFormQuestion(q: BuilderInitial["questions"][number]): FormIn["questions"][number] {
  const base = blankQuestion(q.type);
  base.text = q.text;
  base.required = q.required;
  if (q.type === "RADIO" || q.type === "MULTIPLE_CHOICE") base.optionsText = (q.options as string[]).join("\n");
  if (q.type === "LINEAR_SCALE") {
    const s = q.options as ScaleOptions;
    Object.assign(base, { scaleMin: s.min, scaleMax: s.max, minLabel: s.minLabel ?? "", maxLabel: s.maxLabel ?? "" });
  }
  return base;
}

function toPayloadQuestion(q: FormOut["questions"][number]) {
  let options: unknown;
  if (q.type === "RADIO" || q.type === "MULTIPLE_CHOICE") options = parseOptions(q.optionsText);
  if (q.type === "LINEAR_SCALE") {
    options = { min: q.scaleMin, max: q.scaleMax, minLabel: q.minLabel || undefined, maxLabel: q.maxLabel || undefined };
  }
  return { type: q.type, text: q.text, required: q.required, options };
}

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function SurveyBuilder({ initial }: { initial?: BuilderInitial }) {
  const t = useT();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const locked = !!initial?.locked;

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initial?.title ?? "",
      description: initial?.description ?? "",
      requireLogin: initial?.requireLogin ?? false,
      questions: initial ? initial.questions.map(toFormQuestion) : [blankQuestion()],
    },
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: "questions" });

  async function onSubmit(values: FormOut) {
    setServerError(null);
    const body: Record<string, unknown> = {
      title: values.title,
      description: values.description || null,
      requireLogin: values.requireLogin,
    };
    if (!locked) body.questions = values.questions.map(toPayloadQuestion);

    const res = await fetch(initial?.id ? `/api/surveys/${initial.id}` : "/api/surveys", {
      method: initial?.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setServerError(t("Please check the form and try again."));
      return;
    }
    const data = await res.json().catch(() => ({}));
    router.push(`/dashboard/surveys/${initial?.id ?? data.survey.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>
      )}
      {locked && (
        <p role="status" className="rounded-md border bg-secondary p-3 text-sm">
          {t("This survey already has responses, so only its title and description can be edited.")}
        </p>
      )}

      <Card>
        <CardContent className="space-y-4 p-6">
          <FormField id="title" label={t("Survey title")} error={errors.title?.message}>
            <Input id="title" aria-invalid={!!errors.title} {...register("title")} />
          </FormField>
          <FormField id="description" label={t("Description (shown to respondents)")} error={errors.description?.message}>
            <textarea id="description" rows={3} className={`${selectClass} h-auto py-2`} {...register("description")} />
          </FormField>
          <div className="flex items-start gap-3">
            <input id="requireLogin" type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[hsl(var(--primary))]" aria-describedby="requireLogin-help" {...register("requireLogin")} />
            <div>
              <Label htmlFor="requireLogin">{t("Require respondents to sign in")}</Label>
              <p id="requireLogin-help" className="text-sm text-muted-foreground">{t("Each account can respond only once, which prevents repeat submissions.")}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="questions-heading" className="space-y-4">
        <h2 id="questions-heading" className="text-xl font-semibold">{t("Questions")}</h2>
        {errors.questions?.message && <p role="alert" className="text-sm text-destructive">{errors.questions.message}</p>}

        {fields.map((field, i) => {
          const type = watch(`questions.${i}.type`);
          const qErr = errors.questions?.[i];
          return (
            <Card
              key={field.id}
              draggable={!locked}
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== i) move(dragIndex, i);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={dragIndex === i ? "opacity-50" : undefined}
            >
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    {!locked && <GripVertical className="h-4 w-4 cursor-grab" aria-hidden />}
                    {t("Question {n}", { n: i + 1 })}
                  </span>
                  {!locked && (
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="icon" aria-label={t("Move question {n} up", { n: i + 1 })} disabled={i === 0} onClick={() => move(i, i - 1)}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={t("Move question {n} down", { n: i + 1 })} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={t("Delete question {n}", { n: i + 1 })} disabled={fields.length === 1} onClick={() => remove(i)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <fieldset disabled={locked} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
                    <FormField id={`q-${i}-text`} label={t("Question")} error={qErr?.text?.message}>
                      <Input id={`q-${i}-text`} aria-invalid={!!qErr?.text} {...register(`questions.${i}.text`)} />
                    </FormField>
                    <FormField id={`q-${i}-type`} label={t("Type")}>
                      <select id={`q-${i}-type`} className={selectClass} {...register(`questions.${i}.type`)}>
                        {QUESTION_TYPES.map((qt) => <option key={qt} value={qt}>{t(QUESTION_TYPE_LABELS[qt])}</option>)}
                      </select>
                    </FormField>
                  </div>

                  {(type === "RADIO" || type === "MULTIPLE_CHOICE") && (
                    <FormField id={`q-${i}-opts`} label={t("Options (one per line)")} error={qErr?.optionsText?.message}>
                      <textarea id={`q-${i}-opts`} rows={4} className={`${selectClass} h-auto py-2`} {...register(`questions.${i}.optionsText`)} />
                    </FormField>
                  )}

                  {type === "LINEAR_SCALE" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField id={`q-${i}-min`} label={t("From")} error={qErr?.scaleMin?.message}>
                        <select id={`q-${i}-min`} className={selectClass} {...register(`questions.${i}.scaleMin`)}>
                          <option value={0}>0</option><option value={1}>1</option>
                        </select>
                      </FormField>
                      <FormField id={`q-${i}-max`} label={t("To")} error={qErr?.scaleMax?.message}>
                        <select id={`q-${i}-max`} className={selectClass} {...register(`questions.${i}.scaleMax`)}>
                          {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </FormField>
                      <FormField id={`q-${i}-minl`} label={t("Low label (optional)")}>
                        <Input id={`q-${i}-minl`} {...register(`questions.${i}.minLabel`)} />
                      </FormField>
                      <FormField id={`q-${i}-maxl`} label={t("High label (optional)")}>
                        <Input id={`q-${i}-maxl`} {...register(`questions.${i}.maxLabel`)} />
                      </FormField>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Controller
                      control={control}
                      name={`questions.${i}.required`}
                      render={({ field: f }) => (
                        <Checkbox id={`q-${i}-req`} checked={!!f.value} onCheckedChange={(v) => f.onChange(v === true)} />
                      )}
                    />
                    <Label htmlFor={`q-${i}-req`} className="font-normal">{t("Required")}</Label>
                  </div>
                </fieldset>
              </CardContent>
            </Card>
          );
        })}

        {!locked && (
          <Button type="button" variant="outline" onClick={() => append(blankQuestion())}>
            <Plus className="h-4 w-4" aria-hidden /> {t("Add question")}
          </Button>
        )}
      </section>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? t("Saving…") : initial?.id ? t("Save changes") : t("Create survey")}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>{t("Cancel")}</Button>
      </div>
    </form>
  );
}
