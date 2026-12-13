"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import en from "@messages/en.json";
import { deleteCourse } from "@/app/owner/actions";
import { Trash } from "@/components/icons";
import { Modal } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";

export type OwnerCourse = { id: string; slug: string; code: string | null; name: string; items: number };

const normalise = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

// Figma "Delete this course?". Deleting a course removes all its files too, so the owner has
// to type the course code (or the name, when there is no code) before the button works.
// The server checks this again; the check here is only so the button doesn't mislead.
export function DeleteCourseDialog({ course, onClose }: { course: OwnerCourse; onClose: () => void }) {
  const t = en.owner.deleteCourse;
  const titleId = useId();
  const inputId = useId();
  const expected = course.code ?? course.name;
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const message = (course.items === 0 ? t.messageNone : course.items === 1 ? t.messageOne : t.message)
    .replace("{name}", course.name)
    .replace("{count}", String(course.items));

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await deleteCourse({ courseId: course.id, confirm: typed });
      if (result.ok) onClose();
      else setError(errorText(result.error));
    });
  }

  return (
    <Modal variant="dialog" labelledBy={titleId} onClose={onClose} busy={pending}>
      <form onSubmit={submit} className="flex flex-col gap-4 p-6">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger-subtle">
          <Trash className="text-icon-danger" />
        </span>
        <h2 id={titleId} className="text-title">
          {t.title}
        </h2>
        <p className="text-body text-fg-secondary">{message}</p>
        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-label">
            {t.confirmLabel.replace("{code}", expected)}
          </label>
          <input
            id={inputId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={inputClass}
          />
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
          <button
            type="submit"
            disabled={pending || normalise(typed) !== normalise(expected)}
            className={primaryButton}
          >
            {pending ? t.deleting : t.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
