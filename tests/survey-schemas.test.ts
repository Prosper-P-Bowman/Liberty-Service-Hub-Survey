import { describe, expect, it } from "vitest";
import { createSurveySchema, validateAnswers, type QuestionLike } from "@/lib/survey-schemas";
import { csvCell, toCsv } from "@/lib/csv";

const questions: QuestionLike[] = [
  { id: "r", type: "RADIO", text: "Gender", required: true, options: ["Man", "Woman"] },
  { id: "m", type: "MULTIPLE_CHOICE", text: "Services", required: false, options: ["A", "B", "C"] },
  { id: "s", type: "LINEAR_SCALE", text: "Rate", required: true, options: { min: 1, max: 5 } },
  { id: "t", type: "TEXT", text: "Notes", required: false, options: null },
];

describe("validateAnswers", () => {
  it("accepts valid answers", () => {
    const r = validateAnswers(questions, { r: "Man", m: ["A", "C"], s: 4, t: " hi " });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.answers.find((a) => a.questionId === "m")?.answerText).toBe("A; C");
  });
  it("requires required questions", () => {
    const r = validateAnswers(questions, { m: ["A"] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["r", "s"]);
  });
  it("rejects options outside the question", () => {
    expect(validateAnswers(questions, { r: "Other", s: 3 }).ok).toBe(false);
    expect(validateAnswers(questions, { r: "Man", s: 3, m: ["Z"] }).ok).toBe(false);
  });
  it("rejects out-of-range scale values and unknown question ids", () => {
    expect(validateAnswers(questions, { r: "Man", s: 6 }).ok).toBe(false);
    expect(validateAnswers(questions, { r: "Man", s: 3, bogus: "x" }).ok).toBe(false);
  });
});

describe("createSurveySchema", () => {
  it("requires 2+ unique options for choice questions", () => {
    const base = { title: "T", questions: [{ type: "RADIO", text: "Q", required: true, options: ["a"] }] };
    expect(createSurveySchema.safeParse(base).success).toBe(false);
    base.questions[0].options = ["a", "b"];
    expect(createSurveySchema.safeParse(base).success).toBe(true);
  });
  it("requires at least one question", () => {
    expect(createSurveySchema.safeParse({ title: "T", questions: [] }).success).toBe(false);
  });
});

describe("csv", () => {
  it("quotes special characters and neutralises formulas", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(toCsv([["a", 1]])).toBe("a,1\r\n");
  });
});

describe("updateSurveySchema", () => {
  it("does not reset omitted fields", async () => {
    const { updateSurveySchema } = await import("@/lib/survey-schemas");
    const r = updateSurveySchema.parse({ status: "ACTIVE" });
    expect(r).toEqual({ status: "ACTIVE" });
  });
});
