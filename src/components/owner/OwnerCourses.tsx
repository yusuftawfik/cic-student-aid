"use client";

import { useState } from "react";
import Link from "next/link";
import en from "@messages/en.json";
import { CourseBadge } from "@/components/CourseBadge";
import { EmptyState } from "@/components/EmptyState";
import { FilePdf, Plus, Trash } from "@/components/icons";
import { AddCourseSheet } from "@/components/owner/AddCourseSheet";
import { DeleteCourseDialog, type OwnerCourse } from "@/components/owner/DeleteCourseDialog";
import { VisitorStats } from "@/components/owner/VisitorStats";
import { itemsLabel, plural } from "@/lib/counts";
import type { VisitorCounts } from "@/lib/stats";

const addButton =
  "pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent";

// Figma A1 "Admin courses home": every course with its item count, a trash button on each,
// and an Add course button. The visitor numbers are pinned above all of it.
export function OwnerCourses({ courses, visitors }: { courses: OwnerCourse[]; visitors: VisitorCounts | null }) {
  const o = en.owner;
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<OwnerCourse | null>(null);

  return (
    <div className="mx-auto flex max-w-md flex-col sm:max-w-2xl">
      <VisitorStats counts={visitors} />
      <header className="flex items-start justify-between gap-4 px-6 pt-8 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate font-serif text-display">{en.courses.title}</h1>
          <p className="text-body text-fg-secondary">{plural(courses.length, o.titleCountOne, o.titleCount)}</p>
        </div>
        <span className="mt-3 shrink-0 rounded-full bg-inverse px-3 py-1 text-caption text-fg-inverse">{o.admin}</span>
      </header>

      <main className="flex flex-col gap-4 px-6 pt-2 pb-12">
        {courses.length === 0 ? (
          <EmptyState
            icon={<FilePdf className="text-icon-accent" />}
            title={o.emptyCourses.title}
            message={o.emptyCourses.message}
            action={
              <button type="button" onClick={() => setAdding(true)} className={addButton}>
                <Plus />
                {o.addCourse}
              </button>
            }
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-4">
              <p className="text-small text-fg-secondary">{plural(courses.length, o.listCountOne, o.listCount)}</p>
              <button type="button" onClick={() => setAdding(true)} className={addButton}>
                <Plus />
                {o.addCourse}
              </button>
            </div>
            <ul className="flex flex-col gap-4">
              {courses.map((course, index) => (
                <li key={course.id} className="animate-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                  {/* The name is a link stretched over the whole card; the trash button sits on top of it. */}
                  <div className="pressable relative flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-line-strong/40">
                    <CourseBadge course={course} className="size-14 bg-accent-subtle" />
                    <Link
                      href={`/owner/courses/${course.slug}`}
                      className="flex min-w-0 flex-1 flex-col gap-1 after:absolute after:inset-0 after:rounded-lg"
                    >
                      <span className="truncate text-headline">{course.name}</span>
                      <span className="text-small text-fg-secondary">{itemsLabel(course.items)}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleting(course)}
                      aria-label={o.deleteCourseAria.replace("{name}", course.name)}
                      className="pressable relative z-10 flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                    >
                      <Trash />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {adding && <AddCourseSheet onClose={() => setAdding(false)} />}
      {deleting && <DeleteCourseDialog course={deleting} onClose={() => setDeleting(null)} />}
    </div>
  );
}
