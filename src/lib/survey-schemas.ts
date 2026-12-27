import { z } from "zod";

export const QUESTION_TYPES = ["RADIO", "MULTIPLE_CHOICE", "TEXT", "LINEAR_SCALE"] as const;
export type QuestionTypeName = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionTypeName, string> = {
  RADIO: "Single choice (radio)",
  MULTIPLE_CHOICE: "Multiple choice (checkboxes)",
  TEXT: "Text input",
  LINEAR_SCALE: "Linear scale",
};

export type ScaleOptions = { min: number; max: number; minLabel?: string; maxLabel?: string };

const scaleSchema = z
  .object({
    min: z.number().int().min(0).max(1),
    max: z.number().int().min(2).max(10),
    minLabel: z.string().max(60).optional(),
    maxLabel: z.string().max(60).optional(),
  })
  .refine((s) => s.max > s.min, "Scale max must be greater than min");

const choicesSchema = z
  .array(z.string().trim().min(1).max(200))
  .min(2, "Add at least 2 options")
  .max(30)
  .refine((o) => new Set(o).size === o.length, "Options must be unique");

export const questionSchema = z
  .object({
    type: z.enum(QUESTION_TYPES),
    text: z.string().trim().min(1, "Question text is required").max(500),
    required: z.boolean().default(true),
    options: z.unknown().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type === "RADIO" || q.type === "MULTIPLE_CHOICE") {
      const r = choicesSchema.safeParse(q.options);
      if (!r.success) r.error.issues.forEach((i) => ctx.addIssue({ ...i, path: ["options", ...i.path] }));
    } else if (q.type === "LINEAR_SCALE") {
      const r = scaleSchema.safeParse(q.options);
      if (!r.success) r.error.issues.forEach((i) => ctx.addIssue({ ...i, path: ["options", ...i.path] }));
    }
  });

export const surveyStatusSchema = z.enum(["DRAFT", "ACTIVE", "CLOSED"]);

const surveyBase = {
  title: z.string().trim().min(1, "Title is required").max(150),
  description: z.string().trim().max(1000).optional().nullable(),
  requireLogin: z.boolean().default(false),
};

export const createSurveySchema = z.object({
  ...surveyBase,
  status: surveyStatusSchema.default("DRAFT"),
  questions: z.array(questionSchema).min(1, "Add at least one question").max(100),
});

export const updateSurveySchema = z.object({
  title: surveyBase.title.optional(),
  description: surveyBase.description,
  requireLogin: z.boolean().optional(),
  status: surveyStatusSchema.optional(),
  questions: z.array(questionSchema).min(1).max(100).optional(),
});

export const shareEmailSchema = z.object({
  emails: z.array(z.string().trim().toLowerCase().email()).min(1).max(10),
  message: z.string().trim().max(500).optional(),
});

export type QuestionInput = z.infer<typeof questionSchema>;
export type CreateSurveyInput = z.infer<typeof createSurveySchema>;

/** Normalised question shape used when validating/storing answers. */
export type QuestionLike = {
  id: string;
  type: QuestionTypeName;
  text: string;
  required: boolean;
  options: unknown;
};

export type AnswerPayload = Record<string, string | number | string[] | null | undefined>;

export type CleanAnswer = { questionId: string; answerText: string; answerValue: string | number | string[] };

/**
 * Validates raw answers against the survey's questions. Unknown question ids are
 * rejected, so respondents can only answer real questions.
 */
export function validateAnswers(
  questions: QuestionLike[],
  raw: AnswerPayload
): { ok: true; answers: CleanAnswer[] } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const answers: CleanAnswer[] = [];
  const ids = new Set(questions.map((q) => q.id));
  for (const key of Object.keys(raw)) if (!ids.has(key)) errors[key] = "Unknown question";

  for (const q of questions) {
    const v = raw[q.id];
    const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (q.required) errors[q.id] = "This question is required";
      continue;
    }
    if (q.type === "TEXT") {
      if (typeof v !== "string" || v.length > 5000) errors[q.id] = "Invalid answer";
      else answers.push({ questionId: q.id, answerText: v.trim(), answerValue: v.trim() });
    } else if (q.type === "RADIO") {
      const opts = q.options as string[];
      if (typeof v !== "string" || !opts.includes(v)) errors[q.id] = "Invalid choice";
      else answers.push({ questionId: q.id, answerText: v, answerValue: v });
    } else if (q.type === "MULTIPLE_CHOICE") {
      const opts = q.options as string[];
      if (!Array.isArray(v) || new Set(v).size !== v.length || !v.every((x) => opts.includes(x))) {
        errors[q.id] = "Invalid choice";
      } else answers.push({ questionId: q.id, answerText: v.join("; "), answerValue: v });
    } else {
      const s = q.options as ScaleOptions;
      if (typeof v !== "number" || !Number.isInteger(v) || v < s.min || v > s.max) errors[q.id] = "Invalid value";
      else answers.push({ questionId: q.id, answerText: String(v), answerValue: v });
    }
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, answers };
}
