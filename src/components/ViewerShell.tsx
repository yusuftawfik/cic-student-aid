import { PageSkeleton, ViewerHeader } from "@/components/ViewerHeader";

export type ViewerProps = {
  title: string;
  url: string;
  // The same file, but the Worker makes the browser save it instead of opening it.
  downloadUrl: string;
  pageCount: number;
  backHref: string;
  // Only the owner's copy of the viewer sets this: it adds a delete button to the floating bar.
  ownerDelete?: { materialId: string; sectionLabel: string; redirectTo: string };
};

// What a student sees until the PDF code has loaded: the real header and an empty page.
export function ViewerShell({ title, pageCount, backHref }: ViewerProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col sm:max-w-2xl lg:max-w-none">
      <ViewerHeader title={title} backHref={backHref} page={{ current: 1, total: pageCount }} />
      <main className="mx-auto w-full max-w-md px-6 pt-2 pb-32 sm:max-w-2xl lg:max-w-[720px] lg:px-0">
        <div className="overflow-clip rounded-sm border border-line bg-surface">
          <PageSkeleton />
        </div>
      </main>
    </div>
  );
}
