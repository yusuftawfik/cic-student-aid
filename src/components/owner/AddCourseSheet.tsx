"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import en from "@messages/en.json";
import { createCourse } from "@/app/owner/actions";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";

// Figma "Add course": a name, and a code that can be left empty.
export function AddCourseSheet({ onClose }: { onClose: () => void }) {
  const t = en.owner.addCourseSheet;
  const titleId = useId();
  const nameId = useId();
  const codeId = useId();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createCourse({ name, code });
      if (result.ok) onClose();
      else setError(errorText(result.error));
    });
  }

  return (
    <Modal variant="sheet" labelledBy={titleId} onClose={onClose} busy={pending}>
      <form onSubmit={submit} className="flex flex-col gap-6 px-6 pt-3 pb-8">
        <SheetHandle />
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-title">
            {t.title}
          </h2>
          <p className="text-body text-fg-secondary">{t.description}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-label">
            {t.nameLabel}
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            autoComplete="off"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={codeId} className="flex items-baseline gap-2 text-label">
            {t.codeLabel}
            <span className="font-normal text-fg-secondary">{t.optional}</span>
          </label>
          <input
            id={codeId}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            maxLength={20}
            placeholder={t.codePlaceholder}
            autoComplete="off"
            className={inputClass}
          />
          <p className="text-small text-fg-secondary">{t.codeHint}</p>
        </div>

        {error && (
          <p role="alert" className="text-small text-fg-danger">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>
            {en.owner.cancel}
          </button>
          <button type="submit" disabled={pending || !name.trim()} className={primaryButton}>
            {pending ? t.saving : t.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
