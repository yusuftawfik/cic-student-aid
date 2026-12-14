"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import { CountVisit } from "@/components/CountVisit";
import { ViewerShell, type ViewerProps } from "@/components/ViewerShell";

// The PDF library needs the browser, so it is only imported there. On the server (and
// until it arrives) the student sees the shell, which already has the title and back button.
const PdfViewer = lazy(() => import("@/components/PdfViewer"));

const subscribe = () => () => {};

export function PdfViewerLoader(props: ViewerProps) {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);

  if (!inBrowser) return <ViewerShell {...props} />;

  return (
    <>
      <Suspense fallback={<ViewerShell {...props} />}>
        <PdfViewer {...props} />
      </Suspense>
      {/* Students are counted; the owner (whose copy has the delete bar) is not. */}
      {!props.ownerDelete && <CountVisit />}
    </>
  );
}
