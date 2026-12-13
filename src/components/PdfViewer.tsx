"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import en from "@messages/en.json";
import { ChevronLeft, ChevronRight, CircleAlert } from "@/components/icons";
import { EmptyState } from "@/components/EmptyState";
import { DeleteFileButton } from "@/components/owner/DeleteFileButton";
import { PageSkeleton, ViewerHeader } from "@/components/ViewerHeader";
import type { ViewerProps } from "@/components/ViewerShell";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export default function PdfViewer({ title, url, pageCount, backHref, ownerDelete }: ViewerProps) {
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(pageCount);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [width, setWidth] = useState(0);
  const areaRef = useRef<HTMLDivElement>(null);

  // Draw the page at the width the screen gives it, and again if that changes (rotating a phone).
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  const current = Math.min(page, total);

  function goTo(next: number) {
    setPage(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col lg:max-w-none">
      <ViewerHeader title={title} backHref={backHref} page={failed ? undefined : { current, total }} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-2 pb-32 lg:max-w-[720px] lg:px-0">
        <div ref={areaRef} className={`flex flex-1 flex-col ${failed ? "justify-center" : ""}`}>
          {failed ? (
            <EmptyState
              icon={<CircleAlert className="text-icon-accent" />}
              title={en.viewer.errorTitle}
              message={en.viewer.errorMessage}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false);
                    setAttempt((n) => n + 1);
                  }}
                  className="pressable flex h-12 items-center justify-center rounded-button border border-line bg-surface px-6 text-label"
                >
                  {en.viewer.retry}
                </button>
              }
            />
          ) : (
            <div className="overflow-clip rounded-sm border border-line bg-surface">
              <Document
                key={attempt}
                file={url}
                loading={<PageSkeleton />}
                error={null}
                noData={null}
                onLoadSuccess={({ numPages }) => setTotal(numPages)}
                onLoadError={() => setFailed(true)}
              >
                {width > 0 && (
                  <Page
                    pageNumber={current}
                    width={width - 2}
                    // Text selection and links are skipped: less work for cheap phones.
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    devicePixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
                    loading={<PageSkeleton />}
                    error={null}
                    onRenderError={() => setFailed(true)}
                  />
                )}
              </Document>
            </div>
          )}
        </div>
      </main>
      {/* Students get the bar only while a PDF is showing. The owner always gets it, so a
          broken file can still be deleted. */}
      {(!failed || ownerDelete) && (
        <nav
          aria-label={en.viewer.pageOf.replace("{page}", String(current)).replace("{total}", String(total))}
          className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center pb-[max(2rem,env(safe-area-inset-bottom))]"
        >
          <div className="animate-enter pointer-events-auto flex items-center gap-2 rounded-xl border border-line bg-surface p-2 shadow-floating">
            {!failed && (
              <>
                <button
                  type="button"
                  disabled={current <= 1}
                  onClick={() => goTo(current - 1)}
                  className="pressable flex h-12 items-center justify-center gap-2 rounded-button px-4 text-label text-fg disabled:text-fg-disabled"
                >
                  <ChevronLeft />
                  {en.viewer.previous}
                </button>
                <button
                  type="button"
                  disabled={current >= total}
                  onClick={() => goTo(current + 1)}
                  className="pressable flex h-12 items-center justify-center gap-2 rounded-button bg-accent px-6 text-label text-fg-on-accent disabled:bg-muted disabled:text-fg-disabled"
                >
                  {en.viewer.next}
                  <ChevronRight />
                </button>
              </>
            )}
            {ownerDelete && <DeleteFileButton title={title} {...ownerDelete} />}
          </div>
        </nav>
      )}
    </div>
  );
}
