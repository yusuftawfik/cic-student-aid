"use client";

import { useEffect } from "react";
import { preconnect } from "react-dom";

// Mounted on the student's course page. Two small head starts so a PDF opens faster:
// 1. Open the connection to the PDF Worker now (DNS and TLS), not when the file is tapped.
// 2. Once the page has settled, download the PDF viewer's code in the background.
export function PdfPrefetch() {
  const base = process.env.NEXT_PUBLIC_PDF_BASE_URL;
  if (base) preconnect(base, { crossOrigin: "anonymous" });

  useEffect(() => {
    const timer = window.setTimeout(() => void import("@/components/PdfViewer"), 800);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
