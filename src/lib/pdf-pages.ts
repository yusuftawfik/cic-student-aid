// Runs in the browser only. Opens the chosen file on the owner's own device to count its pages
// (the database needs a page count) and to be sure it really is a readable PDF.
// The PDF library is loaded only when this runs, so it never slows down the admin pages.
export async function countPdfPages(file: File): Promise<number> {
  const { pdfjs } = await import("react-pdf");

  // Always set the worker's address. The library has a default one, but it is a relative path
  // that would be looked up next to the current page (and not found).
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    return pdf.numPages;
  } finally {
    void task.destroy();
  }
}
