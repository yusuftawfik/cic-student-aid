"use client";

import { useId, useRef, useState } from "react";
import en from "@messages/en.json";
import { publishExam } from "@/app/owner/actions";
import { CircleAlert, ClipboardList, Close, Upload } from "@/components/icons";
import { ExamPreview } from "@/components/owner/ExamPreview";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";
import { EXAM_AI_PROMPT, EXAM_TEMPLATE_PATH } from "@/lib/exam-prompt";
import { isPublishable, missingAnswers, parseExamFile, type ExamFile, type ExamQuestion } from "@/lib/exam-schema";
import { DEFAULT_PASS_MARK, DEFAULT_TIME_LIMIT_MINUTES, MAX_EXAM_FILE_BYTES } from "@/lib/limits";

// "60" becomes 60. Anything that isn't a whole number in range becomes null.
function wholeNumber(text: string, min: number, max: number) {
  const trimmed = text.trim();
  if (!/^\d{1,4}$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

// Figma "Add mock exam": pick a JSON file and set the pass mark. (The Figma time limit is gone:
// the quiz page has no timer. The database column stays, filled with a default.) Pressing Add exam does
// not publish yet: it opens a full-screen check of every question (the owner fixes any missing
// answers there), and only "Publish exam" there saves it for students.
// `kind="exercise"` is the same sheet for a quiz in the Exercises tab, which has no pass mark
// either, so that field is left out too.
export function AddExamSheet({
  courseId,
  kind = "exam",
  onClose,
}: {
  courseId: string;
  kind?: "exam" | "exercise";
  onClose: () => void;
}) {
  const isQuiz = kind === "exercise";
  const t = en.owner.exams.addSheet;
  const p = en.owner.exams.preview;
  const titleId = useId();
  const previewTitleId = useId();
  const passId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<"form" | "preview">("form");
  const [exam, setExam] = useState<ExamFile | null>(null);
  // The questions on the preview screen. They start as the file's, and the owner can fill in missing answers.
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [passMark, setPassMark] = useState(String(DEFAULT_PASS_MARK));
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A quiz has no pass mark; the database just keeps the usual default for it.
  const pass = isQuiz ? DEFAULT_PASS_MARK : wholeNumber(passMark, 0, 100);

  async function choose(picked: File | undefined) {
    if (!picked) return;
    setExam(null);
    setFileError(null);
    setProblems([]);

    const looksLikeJson = picked.type === "application/json" || /\.json$/i.test(picked.name);
    if (!looksLikeJson || picked.size === 0 || picked.size > MAX_EXAM_FILE_BYTES) {
      setFileError(t.notJson);
      return;
    }

    let text: string;
    try {
      text = await picked.text();
    } catch {
      setFileError(t.unreadable);
      return;
    }

    const result = parseExamFile(text);
    if (!result.ok) {
      setProblems(result.issues);
      return;
    }
    setExam(result.exam);
    setQuestions(result.exam.questions);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(EXAM_AI_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // The browser refused (for example, no permission). The button just stays as it is.
    }
  }

  function pick(questionIndex: number, optionIndex: number) {
    setQuestions((list) =>
      list.map((question, i) =>
        i === questionIndex ? { ...question, correct: optionIndex, answer_source: "admin" as const } : question,
      ),
    );
  }

  async function publish() {
    if (!exam || pass === null || !isPublishable(questions)) return;
    setBusy(true);
    setError(null);
    try {
      const result = await publishExam({
        courseId,
        kind,
        title: exam.title,
        timeLimitMinutes: DEFAULT_TIME_LIMIT_MINUTES,
        passMark: pass,
        questions,
      });
      if (result.ok) {
        onClose();
        return;
      }
      setError(errorText(result.error));
    } catch {
      setError(en.owner.errors.failed);
    }
    setBusy(false);
  }

  const total = questions.length;
  const missing = missingAnswers(questions).length;
  const summary = (isQuiz ? (total === 1 ? p.summaryQuizOne : p.summaryQuiz) : total === 1 ? p.summaryOne : p.summary)
    .replace("{questions}", String(total))
    .replace("{pass}", String(pass ?? ""));

  /* ---------- Step 2: check every question, then publish ---------- */
  if (step === "preview" && exam) {
    return (
      <Modal variant="full" labelledBy={previewTitleId} onClose={() => setStep("form")} busy={busy}>
        <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 pt-10 pb-8">
          <div className="flex flex-col gap-1">
            <p className="text-overline uppercase text-fg-secondary">{p.title}</p>
            <h2 id={previewTitleId} dir="auto" className="break-words text-title">
              {exam.title}
            </h2>
            <p className="text-small text-fg-secondary">{summary}</p>
          </div>

          <p
            role="status"
            className={`rounded-lg border p-4 text-small ${
              missing > 0
                ? "border-line-accent bg-accent-subtle text-fg"
                : "border-line-success bg-success-subtle text-fg-success"
            }`}
          >
            {missing === 0 ? p.complete : missing === 1 ? p.missingOne : p.missing.replace("{count}", String(missing))}
          </p>

          <ExamPreview questions={questions} onPick={pick} />
        </div>

        <div className="sticky bottom-0 border-t border-line bg-surface">
          <div className="mx-auto flex max-w-2xl flex-col gap-3 px-6 py-4">
            {error && (
              <p role="alert" className="text-small text-fg-danger">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setStep("form")} disabled={busy} className={secondaryButton}>
                {p.back}
              </button>
              <button type="button" onClick={publish} disabled={busy || missing > 0} className={primaryButton}>
                {busy ? p.publishing : p.publish}
              </button>
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  /* ---------- Step 1: the form from Figma ---------- */
  const hasProblem = fileError !== null || problems.length > 0;

  return (
    <Modal variant="sheet" labelledBy={titleId} onClose={onClose}>
      <div className="flex flex-col gap-6 px-6 pt-3 pb-8">
        <SheetHandle />
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-title">
            {isQuiz ? t.titleQuiz : t.title}
          </h2>
          <p className="text-body text-fg-secondary">{isQuiz ? t.descriptionQuiz : t.description}</p>
        </div>

        <div className="flex flex-col gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              void choose(event.target.files?.[0]);
              // Forget the pick, so choosing the same file again still counts as a change.
              event.target.value = "";
            }}
          />

          {exam ? (
            <div className="flex items-center gap-4 rounded-lg border border-line-accent bg-surface p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                <ClipboardList className="text-icon-accent" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span dir="auto" className="break-words text-headline">
                  {exam.title}
                </span>
                <span className="text-small text-fg-secondary">
                  {(exam.questions.length === 1 ? t.metaOne : t.meta).replace("{questions}", String(exam.questions.length))}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setExam(null)}
                aria-label={t.remove}
                className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
              >
                <Close />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="pressable flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-accent bg-accent-subtle p-6 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-surface">
                {hasProblem ? <CircleAlert className="text-icon-accent" /> : <Upload className="text-icon-accent" />}
              </span>
              <span className="text-headline">{hasProblem ? t.failTitle : t.choose}</span>
              <span role={hasProblem ? "alert" : undefined} className="text-small text-fg-secondary">
                {problems.length > 0 ? t.problems : (fileError ?? t.hint)}
              </span>
            </button>
          )}

          {problems.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg border border-line bg-muted p-4 text-small">
              {problems.map((problem, index) => (
                <li key={index} className="break-words">
                  {problem}
                </li>
              ))}
            </ul>
          )}

          {!exam && (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={EXAM_TEMPLATE_PATH}
                  download="exam-template.json"
                  className="text-label underline underline-offset-2"
                >
                  {t.downloadTemplate}
                </a>
                <button type="button" onClick={copyPrompt} className="text-label underline underline-offset-2">
                  {copied ? t.copied : t.copyPrompt}
                </button>
              </div>
              <p className="text-small text-fg-secondary">{t.promptHelp}</p>
            </div>
          )}
        </div>

        {!isQuiz && (
        <div className="flex flex-col gap-2">
          <label htmlFor={passId} className="text-label">
            {t.passMark}
          </label>
          <div className="relative">
            <input
              id={passId}
              value={passMark}
              onChange={(event) => setPassMark(event.target.value)}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={pass === null}
              className={`${inputClass} pe-14`}
            />
            <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-body text-fg-secondary">
              %
            </span>
          </div>
          {pass === null && (
            <p role="alert" className="text-small text-fg-danger">
              {t.passInvalid}
            </p>
          )}
        </div>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className={secondaryButton}>
            {en.owner.cancel}
          </button>
          <button
            type="button"
            onClick={() => setStep("preview")}
            disabled={!exam || pass === null}
            className={primaryButton}
          >
            {t.submit}
          </button>
        </div>
      </div>
    </Modal>
  );
}
