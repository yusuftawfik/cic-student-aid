"use client";

import { useId, useRef, useState } from "react";
import en from "@messages/en.json";
import { createUpload, finishUpload } from "@/app/owner/actions";
import { CircleAlert, Close, FilePdf, Upload } from "@/components/icons";
import { Modal, SheetHandle } from "@/components/owner/Modal";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/owner/styles";
import { SegmentedControl } from "@/components/SegmentedControl";
import { MAX_PDF_BYTES } from "@/lib/limits";
import { countPdfPages } from "@/lib/pdf-pages";
import { sectionTitle } from "@/lib/sections";
import type { Section } from "@/lib/types";
import { megabytes, putFile, titleFromFileName } from "@/lib/upload-client";

// An error whose text is already meant for the owner to read.
class UploadProblem extends Error {}

// Figma "Add file": pick a section, pick a PDF, watch it upload.
// The three steps are: count the pages here, send the file straight to R2, then list it.
// `sections` are the ones in this course that take files (not mock exams).
export function AddFileSheet({
  courseId,
  sections,
  initialSectionId,
  onClose,
}: {
  courseId: string;
  sections: Section[];
  initialSectionId: string;
  onClose: () => void;
}) {
  const t = en.owner.addFileSheet;
  const titleId = useId();
  const [sectionId, setSectionId] = useState<string>(initialSectionId);
  const [file, setFile] = useState<File | null>(null);
  // The name students see. It starts as the file's own name and the owner can change it.
  const [title, setTitle] = useState("");
  const nameId = useId();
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
      setFile(null);
      setError(t.failMessage);
      return;
    }
    setError(null);
    setFile(picked);
    setTitle(titleFromFileName(picked.name));
  }

  async function upload() {
    if (!file) return;
    cancelledRef.current = false;
    setBusy(true);
    setError(null);
    setLoaded(0);

    // If the owner pressed Cancel while we were waiting on something, stop before the next step.
    const checkpoint = () => {
      if (cancelledRef.current) throw new UploadProblem("");
    };

    try {
      let pageCount: number;
      try {
        pageCount = await countPdfPages(file);
      } catch {
        throw new UploadProblem(t.unreadable);
      }
      checkpoint();

      const created = await createUpload({ courseId, sectionId, size: file.size });
      if (!created.ok) throw new UploadProblem(errorText(created.error));
      checkpoint();

      await putFile(created.url, file, setLoaded, (xhr) => {
        xhrRef.current = xhr;
      });
      checkpoint();

      const done = await finishUpload({
        courseId,
        sectionId,
        key: created.key,
        title,
        pageCount,
      });
      if (!done.ok) throw new UploadProblem(done.error === "invalid" ? t.failMessage : errorText(done.error));

      onClose();
    } catch (problem) {
      if (cancelledRef.current) return;
      setFile(null);
      setError(problem instanceof UploadProblem && problem.message ? problem.message : t.networkError);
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

  const percent = file && file.size > 0 ? Math.min(100, Math.round((loaded / file.size) * 100)) : 0;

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
          <p className="text-overline uppercase text-fg-secondary">{t.section}</p>
          <SegmentedControl
            kind="choice"
            label={t.section}
            options={sections.map((section) => ({ key: section.id, label: sectionTitle(section) }))}
            value={sectionId}
            onChange={setSectionId}
            disabled={busy}
          />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-overline uppercase text-fg-secondary">{t.file}</p>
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

          {file ? (
            <div className="flex flex-col gap-3 rounded-lg border border-line-accent bg-surface p-4">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                  <FilePdf className="text-icon-accent" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="break-words text-headline">{file.name}</span>
                  <span className="text-small text-fg-secondary">
                    {busy
                      ? t.progress.replace("{loaded}", megabytes(loaded)).replace("{total}", megabytes(file.size))
                      : t.meta.replace("{size}", megabytes(file.size))}
                  </span>
                </div>
                {busy ? (
                  <span className="shrink-0 text-label">{percent}%</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label={t.remove}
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
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="pressable flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-accent bg-accent-subtle p-6 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-surface">
                {error ? <CircleAlert className="text-icon-accent" /> : <Upload className="text-icon-accent" />}
              </span>
              <span className="text-headline">{error ? t.failTitle : t.choose}</span>
              <span role={error ? "alert" : undefined} className="text-small text-fg-secondary">
                {error ?? t.hint}
              </span>
            </button>
          )}
        </div>

        {file && (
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
            <p className="text-small text-fg-secondary">{t.nameHint}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={cancel} className={secondaryButton}>
            {en.owner.cancel}
          </button>
          <button type="button" onClick={upload} disabled={!file || !title.trim() || busy} className={primaryButton}>
            {busy ? t.uploading : t.submit}
          </button>
        </div>
      </div>
    </Modal>
  );
}
