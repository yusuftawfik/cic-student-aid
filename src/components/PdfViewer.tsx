"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import en from "@messages/en.json";
import { ChevronLeft, ChevronRight, CircleAlert, Download } from "@/components/icons";
import { EmptyState } from "@/components/EmptyState";
import { DeleteFileButton } from "@/components/owner/DeleteFileButton";
import { PageSkeleton, ViewerHeader } from "@/components/ViewerHeader";
import type { ViewerProps } from "@/components/ViewerShell";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export default function PdfViewer({ title, url, downloadUrl, pageCount, backHref, ownerDelete }: ViewerProps) {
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
    <div className="mx-auto flex min-h-dvh max-w-md flex-col sm:max-w-2xl lg:max-w-none">
      <ViewerHeader title={title} backHref={backHref} page={failed ? undefined : { current, total }} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-2 pb-32 sm:max-w-2xl lg:max-w-[720px] lg:px-0">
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
      {/* The bar is always there: if a PDF can't be shown, the download button still works,
          and the owner can still delete a broken file. */}
      <nav
        aria-label={en.viewer.pageOf.replace("{page}", String(current)).replace("{total}", String(total))}
        className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center px-3 pb-[max(2rem,env(safe-area-inset-bottom))]"
      >
        <div className="animate-enter pointer-events-auto flex max-w-full items-center gap-2 rounded-xl border border-line bg-surface p-2 shadow-floating">
          {!failed && (
            <>
              <button
                type="button"
                disabled={current <= 1}
                onClick={() => goTo(current - 1)}
                aria-label={en.viewer.previous}
                className="pressable flex h-12 items-center justify-center gap-2 rounded-button px-3 text-label text-fg min-[400px]:px-4 disabled:text-fg-disabled"
              >
                <ChevronLeft />
                {/* Small phones get just the arrow, so the bar still fits next to the other buttons. */}
                <span className="hidden min-[400px]:inline">{en.viewer.previous}</span>
              </button>
              <button
                type="button"
                disabled={current >= total}
                onClick={() => goTo(current + 1)}
                aria-label={en.viewer.next}
                className="pressable flex h-12 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent min-[400px]:px-6 disabled:bg-muted disabled:text-fg-disabled"
              >
                <span className="hidden min-[400px]:inline">{en.viewer.next}</span>
                <ChevronRight />
              </button>
            </>
          )}
          <a
            href={downloadUrl}
            download={`${title}.pdf`}
            aria-label={en.course.download.replace("{title}", title)}
            className="pressable flex size-12 shrink-0 items-center justify-center rounded-button border border-line text-icon-secondary hover:bg-muted hover:text-icon"
          >
            <Download />
          </a>
          {ownerDelete && <DeleteFileButton title={title} {...ownerDelete} />}
        </div>
      </nav>
    </div>
  );
}
