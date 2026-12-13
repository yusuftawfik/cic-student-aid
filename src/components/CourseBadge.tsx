import { badgeLines } from "@/lib/course-badge";

// The small square badge from Figma: the course code on two lines ("IS" over "101"),
// or the first letters of the name when a course has no code. The caller sets size and background.
export function CourseBadge({ course, className = "" }: { course: { code: string | null; name: string }; className?: string }) {
  return (
    <span
      className={`flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-md px-1 text-center text-caption text-fg-accent ${className}`}
    >
      {badgeLines(course).map((line, index) => (
        <span key={index} className="max-w-full truncate">
          {line}
        </span>
      ))}
    </span>
  );
}
