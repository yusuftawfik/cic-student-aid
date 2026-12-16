import en from "@messages/en.json";
import type { ExamQuestion } from "@/lib/exam-schema";

// The list of questions in the "Check before publishing" screen. A question without a known answer
// is highlighted, and its options can be tapped to say which one is right. An answer that came
// from the test bank is shown as it is and can't be changed here.
export function ExamPreview({
  questions,
  onPick,
}: {
  questions: ExamQuestion[];
  onPick: (questionIndex: number, optionIndex: number) => void;
}) {
  const p = en.owner.exams.preview;

  return (
    <ol className="flex flex-col gap-4">
      {questions.map((question, index) => {
        const missing = question.correct === null;
        const editable = question.answer_source !== "test_bank";

        return (
          <li
            key={`${question.number}-${index}`}
            className={`flex flex-col gap-3 rounded-lg border p-4 ${
              missing ? "border-dashed border-line-accent bg-accent-subtle" : "border-line bg-surface"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-overline uppercase text-fg-secondary">
                {p.question.replace("{number}", String(question.number))} ·{" "}
                {question.type === "mcq" ? p.mcq : p.trueFalse}
              </p>
              {missing ? (
                <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-caption text-fg-on-accent">
                  {p.noAnswer}
                </span>
              ) : (
                question.answer_source === "admin" && (
                  <span className="shrink-0 text-caption text-fg-secondary">{p.addedByYou}</span>
                )
              )}
            </div>

            {/* Uploaded text is shown as written, in whichever direction its language reads. */}
            <p dir="auto" className="break-words text-headline">
              {question.question}
            </p>

            <ul className="flex flex-col gap-2">
              {question.options.map((option, optionIndex) => {
                const isCorrect = question.correct === optionIndex;
                const box = `flex w-full items-center gap-3 rounded-md border p-3 text-start ${
                  isCorrect ? "border-line-success bg-success-subtle" : "border-line bg-surface"
                }`;
                const content = (
                  <>
                    <span dir="auto" className="min-w-0 flex-1 break-words text-body">
                      {option}
                    </span>
                    {isCorrect && <span className="shrink-0 text-caption text-fg-success">{p.correct}</span>}
                  </>
                );

                return (
                  <li key={optionIndex}>
                    {editable ? (
                      <button
                        type="button"
                        aria-pressed={isCorrect}
                        onClick={() => onPick(index, optionIndex)}
                        className={`pressable ${box}`}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className={box}>{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>

            {question.explanation && (
              <div className="flex flex-col gap-1 rounded-md bg-muted p-3">
                <p className="text-overline uppercase text-fg-secondary">{p.explanation}</p>
                <p dir="auto" className="break-words text-small">
                  {question.explanation}
                </p>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
