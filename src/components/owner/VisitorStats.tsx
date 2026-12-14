import en from "@messages/en.json";
import type { VisitorCounts } from "@/lib/stats";

// The owner's two visitor numbers, pinned above everything else on the admin home so they stay
// put however many courses there are (or none). Built from the existing card style and tokens.
// If the numbers couldn't be read, the cards show a dash instead of breaking the page.
export function VisitorStats({ counts }: { counts: VisitorCounts | null }) {
  const v = en.owner.visitors;
  const show = (value: number | undefined) => (value === undefined ? "—" : value.toLocaleString("en"));

  return (
    <section aria-label={v.title} className="animate-enter px-6 pt-14">
      <dl className="grid grid-cols-2 divide-x divide-line rounded-lg border border-line bg-surface">
        <div className="flex min-w-0 flex-col gap-1 p-4">
          <dt className="text-overline text-fg-secondary uppercase">{v.thisWeek}</dt>
          <dd className="text-stat">{show(counts?.thisWeek)}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1 p-4">
          <dt className="text-overline text-fg-secondary uppercase">{v.allTime}</dt>
          <dd className="text-stat">{show(counts?.allTime)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-caption text-fg-secondary">{counts ? v.note : v.unavailable}</p>
    </section>
  );
}
