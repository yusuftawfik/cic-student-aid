"use client";

import { useId } from "react";
import en from "@messages/en.json";
import { Trash } from "@/components/icons";
import { Modal } from "@/components/owner/Modal";
import { primaryButton, secondaryButton } from "@/components/owner/styles";
import { clearHistory } from "@/lib/quiz-storage";

// Figma "Clear your history?": removes the student's checked answers and best scores for the
// quizzes on this list, from this device only. It reuses the owner's pop-up, which is a plain dialog.
export function ClearHistoryDialog({
  examIds,
  kind = "exam",
  onClose,
}: {
  examIds: string[];
  kind?: "exam" | "exercise";
  onClose: () => void;
}) {
  const t = en.quiz.clear;
  const titleId = useId();

  function clear() {
    clearHistory(examIds);
    onClose();
  }

  return (
    <Modal variant="dialog" labelledBy={titleId} onClose={onClose}>
      <div className="flex flex-col gap-4 p-6">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-subtle">
          <Trash className="text-icon-danger" />
        </span>
        <h2 id={titleId} className="text-title">
          {t.title}
        </h2>
        <p className="text-body text-fg-secondary">{kind === "exercise" ? t.messageQuiz : t.message}</p>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t.cancel}
          </button>
          <button type="button" onClick={clear} className={primaryButton}>
            {t.confirm}
          </button>
        </div>
      </div>
    </Modal>
  );
}
