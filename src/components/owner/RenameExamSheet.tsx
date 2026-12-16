"use client";

import { useId, useState } from "react";
import en from "@messages/en.json";
import { renameExam } from "@/app/owner/actions";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";
import { MAX_EXAM_TITLE } from "@/lib/limits";

// Change the name of a mock exam or an exercise quiz without touching its questions.
// `kind="exercise"` words it for a quiz.
export function RenameExamSheet({
  exam,
  kind = "exam",
  onClose,
}: {
  exam: { id: string; title: string };
  kind?: "exam" | "exercise";
  onClose: () => void;
}) {
  const t = en.owner.exams.rename;
  const titleId = useId();
  const nameId = useId();
  const [title, setTitle] = useState(exam.title);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const result = await renameExam({ examId: exam.id, title });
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

  const changed = title.trim() !== exam.title;

  return (
    <Modal variant="sheet" labelledBy={titleId} onClose={onClose} busy={busy}>
      <div className="flex flex-col gap-6 px-6 pt-3 pb-8">
        <SheetHandle />
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-title">
            {kind === "exercise" ? t.titleQuiz : t.title}
          </h2>
          <p className="text-body text-fg-secondary">{t.description}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-label">
            {t.nameLabel}
          </label>
          <input
            id={nameId}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_EXAM_TITLE}
            disabled={busy}
            autoComplete="off"
            dir="auto"
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="text-small text-fg-danger">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryButton}>
            {en.owner.cancel}
          </button>
          <button type="button" onClick={save} disabled={busy || !title.trim() || !changed} className={primaryButton}>
            {busy ? t.saving : t.submit}
          </button>
        </div>
      </div>
    </Modal>
  );
}
