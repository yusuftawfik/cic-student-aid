import en from "@messages/en.json";
import { PageSkeleton } from "@/components/ViewerHeader";

// Opening a PDF: the header's shape and an empty page, until the viewer's own page arrives.
export default function Loading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={en.viewer.loading}
      className="mx-auto flex min-h-dvh max-w-md flex-col sm:max-w-2xl lg:max-w-none"
    >
      <div className="flex items-center gap-4 px-6 pt-14 pb-4 lg:px-12 lg:py-6">
        <div className="size-12 shrink-0 animate-pulse rounded-button bg-muted" />
        <div className="h-6 w-1/2 animate-pulse rounded-button bg-muted" />
      </div>
      <div className="mx-auto w-full max-w-md px-6 pt-2 pb-32 sm:max-w-2xl lg:max-w-[clamp(720px,62vw,1100px)] lg:px-0">
        <div className="overflow-clip rounded-sm border border-line bg-surface">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}
