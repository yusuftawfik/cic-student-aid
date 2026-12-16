"use client";

import { useState } from "react";
import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import { Printer } from "@/components/icons";
import { optionLetter, percentOf, type QuizQuestion } from "@/lib/quiz";
import { clearChecked, saveBest, saveChecked, useChecked } from "@/lib/quiz-storage";

const primaryButton =
  "pressable flex h-12 w-full items-center justify-center rounded-button bg-accent px-4 text-label text-fg-on-accent disabled:bg-muted disabled:text-fg-disabled";
const secondaryButton =
  "pressable flex h-12 w-full items-center justify-center rounded-button border border-line bg-surface px-4 text-label";

// One question: its options, a Check answer button, and (after checking) whether it was right.
function QuestionCard({
  question,
  index,
  total,
  checkedPick,
  pick,
  onPick,
  onCheck,
}: {
  question: QuizQuestion;
  index: number;
  total: number;
  // The option the student locked in with Check answer, or undefined while still open.
  checkedPick: number | undefined;
  // The option currently selected (before checking).
  pick: number | undefined;
  onPick: (option: number) => void;
  onCheck: () => void;
}) {
  const t = en.quiz;
  const checked = checkedPick !== undefined;
  const shown = checkedPick ?? pick;
  const right = checked && checkedPick === question.correct;
  const headingId = `question-${question.id}`;

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 sm:p-6">
      <div className="flex flex-col gap-2">
        <p className="text-overline uppercase text-fg-secondary">
          {t.questionOf.replace("{number}", String(index + 1)).replace("{total}", String(total))}
        </p>
        {/* Uploaded text is shown as written, in whichever direction its language reads. */}
        <h2 id={headingId} dir="auto" className="break-words font-serif text-question">
          {question.question}
        </h2>
        <p className="text-small text-fg-secondary">{t.selectOne}</p>
      </div>

      <div role="radiogroup" aria-labelledby={headingId} className="flex flex-col gap-3">
        {question.options.map((option, optionIndex) => {
          const selected = shown === optionIndex;
          const isCorrect = checked && optionIndex === question.correct;
          const isWrongPick = checked && selected && !isCorrect;

          const box = isCorrect
            ? "border-line-success bg-success-subtle"
            : isWrongPick || (!checked && selected)
              ? "border-line-accent bg-accent-subtle"
              : "border-line bg-surface";
          const circle = isCorrect
            ? "border-line-success bg-success text-fg-on-accent"
            : isWrongPick
              ? "border-line-accent bg-danger text-fg-on-danger"
              : selected
                ? "border-line-accent bg-accent text-fg-on-accent"
                : "border-line-strong text-fg-secondary";

          return (
            <button
              key={optionIndex}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={checked}
              onClick={() => onPick(optionIndex)}
              className={`pressable flex w-full items-center gap-4 rounded-lg border p-4 text-start disabled:active:scale-100 ${box}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-small ${circle}`}
              >
                {optionLetter(optionIndex)}
              </span>
              <span dir="auto" className="min-w-0 flex-1 break-words text-body">
                {option}
              </span>
              {isCorrect && <span className="shrink-0 text-caption text-fg-success">{t.correctAnswer}</span>}
              {isWrongPick && <span className="shrink-0 text-caption text-fg-danger">{t.yourAnswer}</span>}
            </button>
          );
        })}
      </div>

      {!checked ? (
        <button type="button" onClick={onCheck} disabled={pick === undefined} className={primaryButton}>
          {t.check}
        </button>
      ) : (
        <div role="status" className="flex flex-col gap-3">
          <p className={`text-headline ${right ? "text-fg-success" : "text-fg-danger"}`}>
            {right ? t.correct : t.incorrect.replace("{letter}", optionLetter(question.correct))}
          </p>
          {question.explanation && (
            <div className="flex flex-col gap-1 rounded-md bg-muted p-4">
              <p className="text-overline uppercase text-fg-secondary">{t.explanation}</p>
              <p dir="auto" className="break-words text-body">
                {question.explanation}
              </p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

// What the printer gets: every question with its options and a blank to tick, then an answer key
// on its own page. It is hidden on screen, and the screen version is hidden when printing.
function PrintSheet({ title, questions }: { title: string; questions: QuizQuestion[] }) {
  const t = en.quiz.printSheet;

  return (
    <div className="hidden text-black print:block">
      <h1 dir="auto" className="text-2xl font-bold">
        {title}
      </h1>
      <p className="mt-2">{t.instructions}</p>
      <p className="mt-4 mb-6">
        {t.name}: ______________________ &nbsp;&nbsp; {t.date}: ______________
      </p>

      <ol className="flex flex-col gap-5">
        {questions.map((question, index) => (
          <li key={question.id} className="break-inside-avoid">
            <p dir="auto" className="font-semibold">
              {index + 1}. {question.question}
            </p>
            <ul className="mt-1 flex flex-col gap-1 ps-6">
              {question.options.map((option, optionIndex) => (
                <li key={optionIndex} dir="auto">
                  ☐ {optionLetter(optionIndex)}. {option}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <div className="print:break-before-page">
        <h2 className="mb-4 text-xl font-bold">{t.answerKey}</h2>
        <ol className="flex flex-col gap-2">
          {questions.map((question, index) => (
            <li key={question.id} className="break-inside-avoid">
              <p dir="auto">
                <span className="font-semibold">
                  {index + 1}. {optionLetter(question.correct)}
                </span>
                {question.explanation ? ` — ${question.explanation}` : ""}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// The whole quiz on one page: scroll down, answer a question, press Check answer, and the
// score summary at the bottom fills in. Grading happens here in the browser.
// `showPass` is false for the Exercises tab's quizzes, which have no pass mark.
export function QuizRunner({
  examId,
  courseSlug,
  title,
  passMark,
  showPass = true,
  questions,
}: {
  examId: string;
  courseSlug: string;
  title: string;
  passMark: number;
  showPass?: boolean;
  questions: QuizQuestion[];
}) {
  const t = en.quiz;
  const checked = useChecked(examId);
  // Options the student has selected but not checked yet. Only checked answers are remembered.
  const [picks, setPicks] = useState<Record<string, number>>({});

  const total = questions.length;
  const checkedCount = questions.filter((question) => checked[question.id] !== undefined).length;
  const correctCount = questions.filter((question) => checked[question.id] === question.correct).length;
  const finished = total > 0 && checkedCount === total;
  const percent = percentOf(correctCount, total);
  const passed = percent >= passMark;

  function check(question: QuizQuestion) {
    const pick = picks[question.id];
    if (pick === undefined || checked[question.id] !== undefined) return;

    const next = { ...checked, [question.id]: pick };
    saveChecked(examId, next);

    // The last question was just checked: remember the score if it is the best so far.
    if (questions.every((item) => next[item.id] !== undefined)) {
      const right = questions.filter((item) => next[item.id] === item.correct).length;
      saveBest(examId, percentOf(right, total));
    }
  }

  function startOver() {
    clearChecked(examId);
    setPicks({});
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <div className="mx-auto flex max-w-md flex-col sm:max-w-2xl print:hidden">
        <header className="flex flex-col gap-4 px-6 pt-14 pb-4">
          <div className="flex items-center gap-4">
            <BackButton href={`/courses/${courseSlug}`} label={en.viewer.back} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h1 dir="auto" className="truncate text-title">
                {title}
              </h1>
              <p className="text-small text-fg-secondary">
                {t.progress.replace("{checked}", String(checkedCount)).replace("{total}", String(total))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              title={t.print}
              className="pressable flex h-12 shrink-0 items-center justify-center gap-2 rounded-button border border-line bg-surface px-4 text-label hover:border-line-strong/40"
            >
              <Printer className="text-icon" />
              {t.printShort}
            </button>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={checkedCount}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${total > 0 ? (checkedCount / total) * 100 : 0}%` }}
            />
          </div>
        </header>

        <main className="flex flex-col gap-6 px-6 pt-2 pb-12">
          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={index}
              total={total}
              checkedPick={checked[question.id]}
              pick={picks[question.id]}
              onPick={(option) => setPicks((current) => ({ ...current, [question.id]: option }))}
              onCheck={() => check(question)}
            />
          ))}

          {/* The score summary. */}
          <section aria-labelledby="quiz-summary" className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6">
            <h2 id="quiz-summary" className="text-title">
              {t.summary.title}
            </h2>
            <div className="flex items-baseline gap-3">
              <p className="text-stat">{percent}%</p>
              <p className="text-body text-fg-secondary">
                {t.summary.correct.replace("{correct}", String(correctCount)).replace("{total}", String(total))}
              </p>
            </div>
            {finished ? (
              <p
                role="status"
                className={`rounded-md border p-4 text-headline ${
                  !showPass || passed
                    ? "border-line-success bg-success-subtle text-fg-success"
                    : "border-line-accent bg-accent-subtle text-fg-danger"
                }`}
              >
                {showPass
                  ? `${passed ? t.summary.passed : t.summary.failed} · ${t.summary.passMark.replace("{pass}", String(passMark))}`
                  : t.summary.done}
              </p>
            ) : (
              <p className="text-small text-fg-secondary">
                {showPass
                  ? `${t.summary.pending} ${t.summary.passMark.replace("{pass}", String(passMark))}.`
                  : t.summary.pendingQuiz}
              </p>
            )}
            <button type="button" onClick={startOver} disabled={checkedCount === 0} className={secondaryButton}>
              {t.summary.startOver}
            </button>
          </section>
        </main>
      </div>

      <PrintSheet title={title} questions={questions} />
    </>
  );
}
