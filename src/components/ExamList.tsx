"use client";

import { useState } from "react";
import Link from "next/link";
import en from "@messages/en.json";
import { ClearHistoryDialog } from "@/components/ClearHistoryDialog";
import { plural } from "@/lib/counts";
import { useBestScores } from "@/lib/quiz-storage";
import type { Exam } from "@/lib/types";

// Figma "Exam list": every practice exam of a course with its question count and pass mark, a
// "Best 78%" or "New" badge, and a Start exam / Retake button. The best score is the student's own,
// kept in this browser, so it is only known once the page is open on their device.
// `kind="exercise"` is the same list for the Exercises tab's quizzes, which have no pass mark.
export function ExamList({
  courseSlug,
  exams,
  kind = "exam",
}: {
  courseSlug: string;
  exams: Exam[];
  kind?: "exam" | "exercise";
}) {
  const t = en.quiz;
  const isQuiz = kind === "exercise";
  const best = useBestScores();
  const [clearing, setClearing] = useState(false);
  // Clear history only appears once the student has a score here to clear.
  const hasHistory = exams.some((exam) => best[exam.id] !== undefined);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-small text-fg-secondary">
          {isQuiz ? t.quizHeading : t.listHeading} · {plural(exams.length, t.availableOne, t.available)}
        </p>
        {hasHistory && (
          <button
            type="button"
            onClick={() => setClearing(true)}
            className="shrink-0 text-label text-fg-secondary underline underline-offset-2"
          >
            {t.clear.button}
          </button>
        )}
      </div>
      {clearing && (
        <ClearHistoryDialog examIds={exams.map((exam) => exam.id)} kind={kind} onClose={() => setClearing(false)} />
      )}
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-[repeat(auto-fill,27rem)]">
        {exams.map((exam, index) => {
          const score = best[exam.id];
          const taken = score !== undefined;

          return (
            <li key={exam.id} className="animate-enter min-w-0" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
              <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 dir="auto" className="min-w-0 break-words text-title">
                    {exam.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-caption ${
                      taken ? "bg-success-subtle text-fg-success" : "bg-muted text-fg-secondary"
                    }`}
                  >
                    {taken ? t.best.replace("{score}", String(score)) : t.new}
                  </span>
                </div>
                <p className="text-small text-fg-secondary">
                  {isQuiz
                    ? plural(exam.questionCount, t.metaPlainOne, t.metaPlain)
                    : (exam.questionCount === 1 ? t.metaOne : t.meta)
                        .replace("{count}", String(exam.questionCount))
                        .replace("{pass}", String(exam.passMark))}
                </p>
                <Link
                  href={`/courses/${courseSlug}/exams/${exam.id}`}
                  className={`pressable flex h-12 items-center justify-center rounded-button px-4 text-label ${
                    taken ? "border border-line bg-surface" : "bg-accent text-fg-on-accent"
                  }`}
                >
                  {taken ? t.retake : isQuiz ? t.startQuiz : t.start}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
