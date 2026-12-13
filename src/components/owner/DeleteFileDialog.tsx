"use client";

import { useId, useState, useTransition } from "react";
import en from "@messages/en.json";
import { deleteMaterial } from "@/app/owner/actions";
import { Trash } from "@/components/icons";
import { Modal } from "@/components/owner/Modal";
import { errorText, primaryButton, secondaryButton } from "@/components/owner/styles";

type DeleteFileDialogProps = {
  file: { id: string; title: string };
  sectionLabel: string;
  // Set by the viewer: once the file is gone there is nothing left to show there.
  redirectTo?: string;
  onClose: () => void;
};

// Figma "Delete this file?" confirmation.
export function DeleteFileDialog({ file, sectionLabel, redirectTo, onClose }: DeleteFileDialogProps) {
  const t = en.owner.deleteFile;
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteMaterial({ materialId: file.id, redirectTo });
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
          {t.title}
        </h2>
        <p className="text-body text-fg-secondary">
          {t.message.replace("{title}", file.title).replace("{section}", sectionLabel)}
        </p>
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
