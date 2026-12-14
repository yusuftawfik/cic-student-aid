"use client";

import { useId, useRef, useState } from "react";
import en from "@messages/en.json";
import { createUpload, updateMaterial } from "@/app/owner/actions";
import { Close, FilePdf } from "@/components/icons";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";
import { MAX_PDF_BYTES } from "@/lib/limits";
import { countPdfPages } from "@/lib/pdf-pages";
import { megabytes, putFile } from "@/lib/upload-client";

// An error whose text is already meant for the owner to read.
class UploadProblem extends Error {}

// "Edit file": change the name students see, and/or swap in a new PDF. The file stays in the
// same course and section. A new PDF goes the same way as an upload: counted here, sent straight
// to R2, then swapped in by the server (which removes the old one afterwards).
export function EditFileSheet({
  file,
  onClose,
}: {
  file: { id: string; courseId: string; sectionId: string; title: string };
  onClose: () => void;
}) {
  const t = en.owner.editFile;
  const a = en.owner.addFileSheet;
  const titleId = useId();
  const nameId = useId();
  const [title, setTitle] = useState(file.title);
  const [replacement, setReplacement] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const cancelledRef = useRef(false);

  function choose(picked: File | undefined) {
    if (!picked) return;
    const looksLikePdf = picked.type === "application/pdf" || /\.pdf$/i.test(picked.name);
    if (!looksLikePdf || picked.size === 0 || picked.size > MAX_PDF_BYTES) {
      setReplacement(null);
      setError(a.failMessage);
      return;
    }
    setError(null);
    setReplacement(picked);
  }

  async function save() {
    cancelledRef.current = false;
    setBusy(true);
    setError(null);
    setLoaded(0);

    // If the owner pressed Cancel while we were waiting on something, stop before the next step.
    const checkpoint = () => {
      if (cancelledRef.current) throw new UploadProblem("");
    };

    try {
      let swap: { key: string; pageCount: number } | undefined;

      if (replacement) {
        let pageCount: number;
        try {
          pageCount = await countPdfPages(replacement);
        } catch {
          throw new UploadProblem(a.unreadable);
        }
        checkpoint();

        const created = await createUpload({
          courseId: file.courseId,
          sectionId: file.sectionId,
          size: replacement.size,
        });
        if (!created.ok) throw new UploadProblem(errorText(created.error));
        checkpoint();

        await putFile(created.url, replacement, setLoaded, (xhr) => {
          xhrRef.current = xhr;
        });
        checkpoint();

        swap = { key: created.key, pageCount };
      }

      const done = await updateMaterial({ materialId: file.id, title, replacement: swap });
      if (!done.ok) throw new UploadProblem(done.error === "invalid" ? a.failMessage : errorText(done.error));

      onClose();
    } catch (problem) {
      if (cancelledRef.current) return;
      setError(problem instanceof UploadProblem && problem.message ? problem.message : a.networkError);
      setBusy(false);
    }
  }

  function cancel() {
    if (busy) {
      cancelledRef.current = true;
      xhrRef.current?.abort();
    }
    onClose();
  }

  const changed = title.trim() !== file.title || replacement !== null;
  const percent = replacement && replacement.size > 0 ? Math.min(100, Math.round((loaded / replacement.size) * 100)) : 0;

  return (
    <Modal variant="sheet" labelledBy={titleId} onClose={cancel} busy={busy}>
      <div className="flex flex-col gap-6 px-6 pt-3 pb-8">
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
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            disabled={busy}
            autoComplete="off"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-overline uppercase text-fg-secondary">{t.fileLabel}</p>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              choose(event.target.files?.[0]);
              // Forget the pick, so choosing the same file again still counts as a change.
              event.target.value = "";
            }}
          />

          {replacement ? (
            <div className="flex flex-col gap-3 rounded-lg border border-line-accent bg-surface p-4">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                  <FilePdf className="text-icon-accent" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="break-words text-headline">{replacement.name}</span>
                  <span className="text-small text-fg-secondary">
                    {busy
                      ? a.progress.replace("{loaded}", megabytes(loaded)).replace("{total}", megabytes(replacement.size))
                      : `${t.newFile} · ${megabytes(replacement.size)}`}
                  </span>
                </div>
                {busy ? (
                  <span className="shrink-0 text-label">{percent}%</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setReplacement(null)}
                    aria-label={a.remove}
                    className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                  >
                    <Close />
                  </button>
                )}
              </div>
              {busy && (
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${percent}%` }} />
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                <FilePdf className="text-icon-accent" />
              </span>
              <p className="min-w-0 flex-1 text-small text-fg-secondary">{t.keep}</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="pressable flex h-11 shrink-0 items-center justify-center rounded-button border border-line bg-surface px-4 text-label"
              >
                {t.replace}
              </button>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-small text-fg-danger">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={cancel} className={secondaryButton}>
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
