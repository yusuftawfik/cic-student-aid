"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import en from "@messages/en.json";
import { ChevronLeft, ChevronRight, CircleAlert, Download, Maximize, Minimize } from "@/components/icons";
import { EmptyState } from "@/components/EmptyState";
import { DeleteFileButton } from "@/components/owner/DeleteFileButton";
import { PageSkeleton, ViewerHeader } from "@/components/ViewerHeader";
import type { ViewerProps } from "@/components/ViewerShell";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// The most pixels one page's canvas may have when zoomed in. Phones (iPhones especially)
// stop drawing canvases much bigger than this, and they use a lot of memory.
const MAX_CANVAS_PIXELS = 10_000_000;

export default function PdfViewer({ title, url, downloadUrl, pageCount, backHref, ownerDelete }: ViewerProps) {
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(pageCount);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [width, setWidth] = useState(0);
  // Height divided by width of the page (A4 until the real page says otherwise).
  const [aspect, setAspect] = useState(1.414);
  // How far the reader has pinch-zoomed in (1 = not at all), rounded to half steps.
  const [zoomLevel, setZoomLevel] = useState(1);
  // Full screen: the header goes away and the page fills the screen. Only the bottom bar stays.
  const [fullscreen, setFullscreen] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);

  // Draw the page at the width the screen gives it, and again if that changes (rotating a phone).
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // Pinch-zooming only stretches the picture the browser already has, which looks blurry.
  // So once the zoom settles, remember how far in the reader is; a sharper copy is drawn for it below.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Tiny zoom is ignored, and half steps stop a shaky pinch from redrawing the page over and over.
        setZoomLevel(viewport.scale < 1.15 ? 1 : Math.ceil(viewport.scale * 2) / 2);
      }, 250);
    };
    viewport.addEventListener("resize", settle);
    return () => {
      viewport.removeEventListener("resize", settle);
      clearTimeout(timer);
    };
  }, []);

  // If the browser itself left full screen (the reader pressed Esc), leave our full screen too.
  // And never leave the browser stuck in full screen when the reader navigates away.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  function toggleFullscreen() {
    const next = !fullscreen;
    setFullscreen(next);
    // Also ask the browser to hide its own bars (desktop, Android). iPhones don't allow that for
    // a web page, so there the layout change alone does the job.
    if (next) void document.documentElement.requestFullscreen?.()?.catch(() => undefined);
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }

  const current = Math.min(page, total);

  // The everyday picture is drawn at the screen's sharpness (up to 3x). The zoomed-in picture is
  // drawn that much sharper again, but never past the pixel budget: phones refuse huge canvases.
  const screenDpr = window.devicePixelRatio || 1;
  const baseDpr = Math.min(screenDpr, 3);
  const pageWidth = Math.max(width - 2, 1);
  const budgetDpr = Math.sqrt(MAX_CANVAS_PIXELS / (pageWidth * pageWidth * aspect));
  const sharpDpr = Math.min(screenDpr * zoomLevel, budgetDpr);
  const showSharp = zoomLevel > 1 && sharpDpr > baseDpr * 1.1;

  function goTo(next: number) {
    setPage(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div
      className={`mx-auto flex min-h-dvh flex-col ${fullscreen ? "max-w-none" : "max-w-md sm:max-w-2xl lg:max-w-none"}`}
    >
      {!fullscreen && (
        <ViewerHeader title={title} backHref={backHref} page={failed ? undefined : { current, total }} />
      )}
      <main
        className={`mx-auto flex w-full flex-1 flex-col pb-32 ${
          fullscreen ? "max-w-[1200px]" : "max-w-md px-6 pt-2 sm:max-w-2xl lg:max-w-[720px] lg:px-0"
        }`}
      >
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
            <div
              className={`overflow-clip bg-surface ${
                fullscreen ? "rounded-none border border-transparent" : "rounded-sm border border-line"
              }`}
            >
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
                  <div className="relative">
                    <Page
                      pageNumber={current}
                      width={pageWidth}
                      // Text selection and links are skipped: less work for cheap phones.
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                      devicePixelRatio={baseDpr}
                      loading={<PageSkeleton />}
                      error={null}
                      onLoadSuccess={(loaded) => setAspect(loaded.originalHeight / loaded.originalWidth)}
                      onRenderError={() => setFailed(true)}
                    />
                    {/* Laid exactly over the page when the reader has zoomed in: same page, drawn sharper.
                        While it is still being drawn it is see-through, so the page underneath stays
                        visible and nothing flashes blank. It is removed again when zoomed back out. */}
                    {showSharp && (
                      <div className="pointer-events-none absolute inset-0 [&_.react-pdf__Page]:bg-transparent!">
                        <Page
                          pageNumber={current}
                          width={pageWidth}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                          devicePixelRatio={sharpDpr}
                          loading={null}
                          error={null}
                        />
                      </div>
                    )}
                  </div>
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
              {/* The header (and its page counter) is hidden in full screen, so the bar shows it. */}
              {fullscreen && (
                <span className="hidden px-1 text-caption text-fg-secondary tabular-nums min-[380px]:block">
                  {en.viewer.pageOf.replace("{page}", String(current)).replace("{total}", String(total))}
                </span>
              )}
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
          {!failed && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? en.viewer.exitFullscreen : en.viewer.fullscreen}
              aria-pressed={fullscreen}
              className="pressable flex size-12 shrink-0 items-center justify-center rounded-button border border-line text-icon-secondary hover:bg-muted hover:text-icon"
            >
              {fullscreen ? <Minimize /> : <Maximize />}
            </button>
          )}
          {ownerDelete && <DeleteFileButton title={title} {...ownerDelete} />}
        </div>
      </nav>
    </div>
  );
}
