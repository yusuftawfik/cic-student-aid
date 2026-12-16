// What a student's quiz page needs to know about one question. No server code in here, so the
// browser and the server can both use it.

export type QuizQuestion = {
  // The permanent ID given when the exam was published. Saved progress is tied to it.
  id: string;
  number: number;
  type: "mcq" | "true_false";
  question: string;
  options: string[];
  // Position of the right option, counting from 0.
  correct: number;
  explanation: string | null;
};

// Turns the questions stored in the database into what the quiz page uses. The owner's upload was
// already checked when it was published, but this still skips anything that doesn't look right
// (and leaves out `answer_source`, which students don't need), so one bad row can't break the page.
export function toQuizQuestions(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];

  const questions: QuizQuestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    const options = q.options;

    if (
      typeof q.id !== "string" ||
      typeof q.question !== "string" ||
      !Array.isArray(options) ||
      options.length < 2 ||
      !options.every((option) => typeof option === "string") ||
      typeof q.correct !== "number" ||
      !Number.isInteger(q.correct) ||
      q.correct < 0 ||
      q.correct >= options.length
    ) {
      continue;
    }

    questions.push({
      id: q.id,
      number: typeof q.number === "number" ? q.number : questions.length + 1,
      type: q.type === "true_false" ? "true_false" : "mcq",
      question: q.question,
      options: options as string[],
      correct: q.correct,
      explanation: typeof q.explanation === "string" && q.explanation.trim() !== "" ? q.explanation : null,
    });
  }
  return questions;
}

// 0 becomes "A", 1 becomes "B", and so on.
export const optionLetter = (index: number) => String.fromCharCode(65 + index);

export const percentOf = (correct: number, total: number) => (total > 0 ? Math.round((correct / total) * 100) : 0);
