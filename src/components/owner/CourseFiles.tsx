"use client";

import { useState } from "react";
import Link from "next/link";
import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import type { TabKey } from "@/components/CourseTabs";
import { EmptyState } from "@/components/EmptyState";
import { FileNotes, FilePdf, Plus, Trash } from "@/components/icons";
import { AddFileSheet } from "@/components/owner/AddFileSheet";
import { DeleteFileDialog } from "@/components/owner/DeleteFileDialog";
import { SegmentedControl } from "@/components/SegmentedControl";
import { plural } from "@/lib/counts";
import type { Category } from "@/lib/types";

export type OwnerFile = { id: string; category: Category; title: string; pageCount: number };

const tabKeys: TabKey[] = ["material", "exercises", "notes", "exams"];

// Figma A2 "Admin course hub": the student hub, plus an Add file button and a trash button
// on every file. Mock exams get their own screens in Phase 4, so that tab only explains itself.
export function CourseFiles({
  course,
  files,
}: {
  course: { id: string; slug: string; code: string | null; name: string };
  files: OwnerFile[];
}) {
  const o = en.owner;
  const [tab, setTab] = useState<TabKey>("material");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<OwnerFile | null>(null);

  const list = tab === "exams" ? [] : files.filter((file) => file.category === tab);
  const empty = en.course.empty[tab];

  return (
    <div className="mx-auto flex max-w-md flex-col">
      <header className="flex items-center gap-4 px-6 pt-14 pb-4">
        <BackButton href="/owner" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-title">{course.name}</h1>
          {course.code && <p className="text-small text-fg-secondary">{course.code}</p>}
        </div>
      </header>

      <main className="flex flex-col gap-4 px-6 pt-2 pb-12">
        <SegmentedControl
          kind="tabs"
          options={tabKeys.map((key) => ({ key, label: en.tabs[key] }))}
          value={tab}
          onChange={setTab}
        />

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="animate-fade flex flex-col gap-4">
          {tab === "exams" ? (
            <EmptyState icon={<FileNotes className="text-icon-accent" />} title={empty.title} message={empty.message} />
          ) : (
            <>
              <div className="flex items-center justify-between gap-4">
                <p className="min-w-0 text-small text-fg-secondary">
                  {en.course.sections[tab]} · {plural(list.length, o.filesOne, o.files)}
                </p>
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent"
                >
                  <Plus />
                  {o.addFile}
                </button>
              </div>

              {list.length === 0 ? (
                <EmptyState
                  icon={tab === "notes" ? <FileNotes className="text-icon-accent" /> : <FilePdf className="text-icon-accent" />}
                  title={empty.title}
                  message={empty.message}
                />
              ) : (
                <ul className="flex flex-col gap-4">
                  {list.map((file, index) => (
                    <li key={file.id} className="animate-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                      <div className="pressable relative flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-line-strong/40">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                          <FilePdf className="text-icon-accent" />
                        </span>
                        <Link
                          href={`/owner/courses/${course.slug}/docs/${file.id}`}
                          className="flex min-w-0 flex-1 flex-col gap-1 after:absolute after:inset-0 after:rounded-lg"
                        >
                          <span className="truncate text-headline">{file.title}</span>
                          <span className="text-small text-fg-secondary">
                            {en.course.documentMeta.replace("{count}", String(file.pageCount))}
                          </span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleting(file)}
                          aria-label={o.deleteFileAria.replace("{title}", file.title)}
                          className="pressable relative z-10 flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                        >
                          <Trash />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </main>

      {adding && (
        <AddFileSheet
          courseId={course.id}
          initialCategory={tab === "exams" ? "material" : tab}
          onClose={() => setAdding(false)}
        />
      )}
      {deleting && (
        <DeleteFileDialog
          file={deleting}
          sectionLabel={en.tabs[deleting.category]}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
