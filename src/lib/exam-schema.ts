import { z } from "zod";
import { MAX_EXAM_FILE_BYTES, MAX_EXAM_TITLE, MAX_QUESTIONS_PER_EXAM } from "@/lib/limits";

// The shape of a mock exam file (the JSON the owner uploads), and the checks it must pass.
// No server code in here: the owner's browser runs the same checks before uploading, and the
// server runs them again, because the server never trusts the browser.

const MAX_OPTIONS = 8;

const required = (max: number) => z.string().trim().min(1, "is empty").max(max, `is longer than ${max} characters`);

export const QUESTION_TYPES = ["mcq", "true_false"] as const;
export const ANSWER_SOURCES = ["test_bank", "admin", "missing"] as const;

export const questionSchema = z
  .object({
    number: z.number().int("must be a whole number").positive("must be 1 or more"),
    type: z.enum(QUESTION_TYPES),
    question: required(2000),
    options: z.array(required(500)).min(2, "needs at least 2 options").max(MAX_OPTIONS, `can have at most ${MAX_OPTIONS} options`),
    // Position of the right option, counting from 0. null when the test bank doesn't say.
    correct: z.number().int("must be a whole number").min(0, "can't be negative").nullable(),
    // Optional. An empty string counts as "no explanation".
    explanation: z
      .string()
      .trim()
      .max(3000, "is longer than 3000 characters")
      .nullable()
      .transform((text) => (text === "" ? null : text)),
    answer_source: z.enum(ANSWER_SOURCES),
  })
  .superRefine((q, ctx) => {
    const problem = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

    if (q.type === "true_false" && q.options.length !== 2) problem("options", "must have exactly 2 options for a true/false question");
    if (q.correct !== null && q.correct >= q.options.length) problem("correct", "points at an option that doesn't exist");
    if (q.correct === null && q.answer_source !== "missing") problem("answer_source", 'must be "missing" when "correct" is null');
    if (q.correct !== null && q.answer_source === "missing") problem("answer_source", 'can\'t be "missing" when "correct" is set');
  });

export const examFileSchema = z
  .object({
    title: required(MAX_EXAM_TITLE),
    questions: z
      .array(questionSchema)
      .min(1, "has no questions")
      .max(MAX_QUESTIONS_PER_EXAM, `has more than ${MAX_QUESTIONS_PER_EXAM} questions`),
  })
  .superRefine((exam, ctx) => {
    const seen = new Set<number>();
    exam.questions.forEach((q, index) => {
      if (seen.has(q.number)) {
        ctx.addIssue({ code: "custom", path: ["questions", index, "number"], message: `is used twice (${q.number})` });
      }
      seen.add(q.number);
    });
  });

export type ExamQuestion = z.infer<typeof questionSchema>;
export type ExamFile = z.infer<typeof examFileSchema>;

// What is saved in the database once an exam is published: the same question, plus a permanent ID
// that is given on the first publish and never changes. Student progress is tied to it.
export type StoredQuestion = ExamQuestion & { id: string };

/* ---------- Checking a file ---------- */

export type ParseResult = { ok: true; exam: ExamFile } | { ok: false; issues: string[] };

const MAX_ISSUES_SHOWN = 15;

// "questions › 2 › options" becomes "Question 3: options". Counting starts at 1 for people.
function where(path: PropertyKey[]) {
  if (path[0] === "questions" && typeof path[1] === "number") {
    const rest = path.slice(2).map(String).join(" › ");
    return rest ? `Question ${path[1] + 1}: ${rest}` : `Question ${path[1] + 1}`;
  }
  return path.length > 0 ? path.map(String).join(" › ") : "File";
}

// Turns the raw text of an uploaded file into a checked exam, or a short list of problems in plain words.
export function parseExamFile(text: string): ParseResult {
  if (new TextEncoder().encode(text).length > MAX_EXAM_FILE_BYTES) {
    return { ok: false, issues: ["The file is too large."] };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, "")); // some editors add an invisible mark at the start
  } catch {
    return { ok: false, issues: ["This isn't valid JSON. Ask the AI to return only the JSON, with no extra text around it."] };
  }

  const result = examFileSchema.safeParse(raw);
  if (result.success) return { ok: true, exam: result.data };

  const issues = result.error.issues.map((issue) => `${where(issue.path)} ${issue.message}`);
  const extra = issues.length - MAX_ISSUES_SHOWN;
  return { ok: false, issues: extra > 0 ? [...issues.slice(0, MAX_ISSUES_SHOWN), `…and ${extra} more problems.`] : issues };
}

/* ---------- Missing answers ---------- */

// Questions whose right answer isn't known yet. The preview highlights these and
// publishing is blocked until the list is empty.
export const missingAnswers = (questions: ExamQuestion[]) => questions.filter((q) => q.correct === null);
export const isPublishable = (questions: ExamQuestion[]) => questions.length > 0 && missingAnswers(questions).length === 0;
