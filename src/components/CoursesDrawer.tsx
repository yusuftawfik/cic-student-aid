import Link from "next/link";
import en from "@messages/en.json";
import { CourseBadge } from "@/components/CourseBadge";
import { FooterLinks } from "@/components/FooterLinks";
import { courseSummary } from "@/lib/counts";
import { examsOf, materialsOf, sectionsOf, type Catalog } from "@/lib/data";

// Contents of the desktop drawer (Figma CoursesDrawer): title, course list, footer links.
// Language and theme switches belong to Phase 6, so the PreferencesGroup is not here yet.
export function CoursesDrawer({ catalog, activeSlug }: { catalog: Catalog; activeSlug: string }) {
  return (
    <>
      <div className="flex flex-col gap-2 px-2">
        <p className="font-serif text-display">{en.courses.title}</p>
        <p className="text-body text-fg-secondary">
          {en.courses.enrolled.replace("{count}", String(catalog.courses.length))}
        </p>
      </div>
      <nav aria-label={en.courses.title} className="flex flex-1 flex-col gap-2">
        {catalog.courses.map((course) => {
          const selected = course.slug === activeSlug;
          return (
            <Link
              key={course.slug}
              href={`/courses/${course.slug}`}
              aria-current={selected ? "page" : undefined}
              className={`pressable flex items-center gap-4 rounded-lg border p-4 ${
                selected ? "border-line-accent bg-accent-subtle" : "border-transparent hover:bg-muted"
              }`}
            >
              <CourseBadge course={course} className={`size-12 ${selected ? "bg-surface" : "bg-accent-subtle"}`} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-headline">{course.name}</span>
                <span className="text-small text-fg-secondary">{courseSummary(sectionsOf(catalog, course.id), materialsOf(catalog, course.id), examsOf(catalog, course.id))}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <FooterLinks />
    </>
  );
}
