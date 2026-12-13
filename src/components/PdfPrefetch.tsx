"use client";

import { useEffect } from "react";
import { preconnect } from "react-dom";

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

// Mounted on the student's course page. Two small head starts so a PDF opens faster:
// 1. Open the connection to the PDF Worker now (DNS and TLS), not when the file is tapped.
// 2. Once the phone is idle, download the PDF viewer's code in the background.
// The second one is skipped on Data Saver and slow connections, and it waits for an idle moment
// instead of a fixed timer, so it never competes with the page the student is looking at.
export function PdfPrefetch() {
  const base = process.env.NEXT_PUBLIC_PDF_BASE_URL;
  if (base) preconnect(base, { crossOrigin: "anonymous" });

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
    if (connection?.saveData || connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g") return;

    const load = () => void import("@/components/PdfViewer");

    // Safari has no requestIdleCallback, so it gets a plain timer.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(load, 2000);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
