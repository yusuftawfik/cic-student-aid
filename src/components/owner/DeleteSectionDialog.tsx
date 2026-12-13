"use client";

import { useId, useState, useTransition } from "react";
import en from "@messages/en.json";
import { deleteSection } from "@/app/owner/actions";
import { Trash } from "@/components/icons";
import { Modal } from "@/components/owner/Modal";
import { errorText, primaryButton, secondaryButton } from "@/components/owner/styles";
import { sectionTitle } from "@/lib/sections";
import type { Section } from "@/lib/types";

// "Delete this section?" confirmation. Says how many files go with it, because they are removed too.
export function DeleteSectionDialog({
  section,
  fileCount,
  onClose,
}: {
  section: Section;
  fileCount: number;
  onClose: () => void;
}) {
  const t = en.owner.deleteSection;
  const titleId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const name = sectionTitle(section);
  const message =
    fileCount === 0
      ? t.messageNone.replace("{name}", name)
      : fileCount === 1
        ? t.messageOne.replace("{name}", name)
        : t.message.replace("{name}", name).replace("{count}", String(fileCount));

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteSection({ sectionId: section.id });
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
        <p className="break-words text-body text-fg-secondary">{message}</p>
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
