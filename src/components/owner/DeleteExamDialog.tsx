"use client";

import { useId, useState, useTransition } from "react";
import en from "@messages/en.json";
import { deleteExam } from "@/app/owner/actions";
import { Trash } from "@/components/icons";
import { Modal } from "@/components/owner/Modal";
import { errorText, primaryButton, secondaryButton } from "@/components/owner/styles";

// "Delete this mock exam?" confirmation, in the same style as deleting a file. `kind="exercise"` words it for a quiz.
export function DeleteExamDialog({
  exam,
  kind = "exam",
  onClose,
}: {
  exam: { id: string; title: string };
  kind?: "exam" | "exercise";
  onClose: () => void;
}) {
  const t = en.owner.exams.deleteExam;
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteExam({ examId: exam.id });
      if (result.ok) onClose();
      else setError(errorText(result.error));
    });
  }

  return (
    <Modal variant="dialog" labelledBy={titleId} onClose={onClose} busy={pending}>
      <div className="flex flex-col gap-4 p-6">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-subtle">
          <Trash className="text-icon-danger" />
        </span>
        <h2 id={titleId} className="text-title">
          {kind === "exercise" ? t.titleQuiz : t.title}
        </h2>
        <p className="text-body text-fg-secondary">{t.message.replace("{title}", exam.title)}</p>
        {error && (
          <p role="alert" className="text-small text-fg-danger">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>
            {en.owner.cancel}
          </button>
          <button type="button" onClick={remove} disabled={pending} className={primaryButton}>
            {pending ? t.deleting : t.submit}
          </button>
        </div>
      </div>
    </Modal>
  );
}
