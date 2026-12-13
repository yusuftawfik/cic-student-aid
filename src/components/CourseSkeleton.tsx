import en from "@messages/en.json";

// Shown the moment a course is tapped, while the page itself is still on its way.
// It copies the real course page's shape, so nothing jumps when the content arrives.
export function CourseSkeleton() {
  const block = "animate-pulse bg-muted";

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={en.viewer.loading}
      className="mx-auto flex max-w-md flex-col sm:max-w-2xl lg:max-w-none"
    >
      <header className="flex items-center gap-4 px-6 pt-14 pb-4 lg:p-12 lg:pb-8">
        <div className={`size-12 shrink-0 rounded-button ${block}`} />
        <div className="flex flex-1 flex-col gap-2">
          <div className={`h-6 w-2/3 rounded-button ${block}`} />
          <div className={`h-4 w-1/4 rounded-button ${block}`} />
        </div>
      </header>
      <div className="flex flex-col gap-4 px-6 pt-2 pb-6 lg:px-12">
        <div className={`h-[50px] w-full rounded-lg ${block}`} />
        {[0, 1, 2].map((row) => (
          <div key={row} className={`h-20 w-full rounded-lg ${block}`} />
        ))}
      </div>
    </div>
  );
}
