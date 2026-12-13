import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";

type ViewerHeaderProps = {
  title: string;
  backHref: string;
  backLabel?: string;
  // Shown as "1 / 14". Left out on the error screen.
  page?: { current: number; total: number };
};

export function ViewerHeader({ title, backHref, backLabel = en.viewer.back, page }: ViewerHeaderProps) {
  return (
    <header className="flex items-center gap-4 px-6 pt-14 pb-4 lg:px-12 lg:py-6">
      <BackButton href={backHref} label={backLabel} />
      <h1 className="min-w-0 flex-1 break-words text-title">{title}</h1>
      {page && (
        <span
          aria-live="polite"
          className="shrink-0 rounded-full bg-accent-subtle px-4 py-2 text-caption text-fg-accent"
        >
          {en.viewer.pageOf.replace("{page}", String(page.current)).replace("{total}", String(page.total))}
        </span>
      )}
    </header>
  );
}

// Grey placeholder with a page's proportions (A4), so nothing jumps when the page arrives.
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label={en.viewer.loading}
      className="aspect-[1/1.414] w-full animate-pulse bg-muted"
    />
  );
}
