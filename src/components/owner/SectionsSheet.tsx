"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import en from "@messages/en.json";
import { addSection } from "@/app/owner/actions";
import { Plus, Trash } from "@/components/icons";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, secondaryButton } from "@/components/owner/styles";
import { plural } from "@/lib/counts";
import { MAX_SECTION_NAME } from "@/lib/limits";
import { BUILT_IN_KINDS, sectionTitle } from "@/lib/sections";
import type { Section, SectionKind } from "@/lib/types";

const chipButton =
  "pressable flex h-11 items-center gap-2 rounded-button border border-line bg-surface px-4 text-label disabled:text-fg-disabled";

// The settings sheet next to a course's tabs: delete a section, add a standard one back,
// or add one of your own. Each course has its own list. Deleting asks first (the parent shows
// that dialog), because it removes the section's files too.
export function SectionsSheet({
  courseId,
  sections,
  fileCounts,
  onDelete,
  onClose,
}: {
  courseId: string;
  sections: Section[];
  fileCounts: Record<string, number>;
  onDelete: (section: Section) => void;
  onClose: () => void;
}) {
  const t = en.owner.sections;
  const o = en.owner;
  const titleId = useId();
  const nameId = useId();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The standard sections this course doesn't have (any more).
  const missing = BUILT_IN_KINDS.filter((kind) => !sections.some((section) => section.kind === kind));

  function add(kind: SectionKind, customName?: string) {
    setError(null);
    startTransition(async () => {
      const result = await addSection({ courseId, kind, name: customName });
      if (result.ok) {
        if (kind === "custom") setName("");
      } else {
        setError(errorText(result.error));
      }
    });
  }

  function submitCustom(event: FormEvent) {
    event.preventDefault();
    add("custom", name);
  }

  return (
    <Modal variant="sheet" labelledBy={titleId} onClose={onClose} busy={pending}>
      <div className="flex flex-col gap-6 px-6 pt-3 pb-8">
        <SheetHandle />
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-title">
            {t.title}
          </h2>
          <p className="text-body text-fg-secondary">{t.description}</p>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-overline uppercase text-fg-secondary">{t.current}</p>
          {sections.length === 0 ? (
            <p className="text-small text-fg-secondary">{t.noneMessage}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sections.map((section) => (
                <li
                  key={section.id}
                  className="flex items-center gap-3 rounded-lg border border-line bg-surface py-2 ps-4 pe-2"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words text-headline">{sectionTitle(section)}</span>
                    {section.kind !== "exams" && (
                      <span className="text-small text-fg-secondary">
                        {plural(fileCounts[section.id] ?? 0, o.filesOne, o.files)}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(section)}
                    disabled={pending}
                    aria-label={t.deleteAria.replace("{name}", sectionTitle(section))}
                    className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                  >
                    <Trash />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-overline uppercase text-fg-secondary">{t.add}</p>

          {missing.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {missing.map((kind) => (
                <button key={kind} type="button" onClick={() => add(kind)} disabled={pending} className={chipButton}>
                  <Plus className="size-5" />
                  {en.tabs[kind]}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submitCustom} className="flex flex-col gap-2">
            <label htmlFor={nameId} className="text-label">
              {t.customLabel}
            </label>
            <div className="flex gap-2">
              <input
                id={nameId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={MAX_SECTION_NAME}
                placeholder={t.customPlaceholder}
                autoComplete="off"
                className={`${inputClass} min-w-0 flex-1`}
              />
              <button
                type="submit"
                disabled={pending || !name.trim()}
                className="pressable flex h-12 shrink-0 items-center justify-center rounded-button bg-accent px-5 text-label text-fg-on-accent disabled:bg-muted disabled:text-fg-disabled"
              >
                {pending ? t.adding : t.customAdd}
              </button>
            </div>
          </form>

          {error && (
            <p role="alert" className="text-small text-fg-danger">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>
            {t.done}
          </button>
        </div>
      </div>
    </Modal>
  );
}
