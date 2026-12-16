import Link from "next/link";
import { CourseBadge } from "@/components/CourseBadge";
import { ChevronRight } from "@/components/icons";
import { courseSummary } from "@/lib/counts";
import type { Course, Exam, Material, Section } from "@/lib/types";

export function CourseCard({
  course,
  sections,
  materials,
  exams = [],
}: {
  course: Course;
  sections: Section[];
  materials: Material[];
  exams?: Exam[];
}) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="pressable flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-line-strong/40"
    >
      <CourseBadge course={course} className="size-14 bg-accent-subtle" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-headline">{course.name}</span>
        <span className="text-small text-fg-secondary">{courseSummary(sections, materials, exams)}</span>
      </span>
      <ChevronRight className="text-icon-secondary" />
    </Link>
  );
}
