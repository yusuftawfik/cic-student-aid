"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import { EmptyState } from "@/components/EmptyState";
import { ClipboardList, FileNotes, FilePdf, Edit, Plus, Settings, Trash } from "@/components/icons";
import { AddExamSheet } from "@/components/owner/AddExamSheet";
import { AddFileSheet } from "@/components/owner/AddFileSheet";
import { DeleteExamDialog } from "@/components/owner/DeleteExamDialog";
import { DeleteFileDialog } from "@/components/owner/DeleteFileDialog";
import { DeleteSectionDialog } from "@/components/owner/DeleteSectionDialog";
import { RenameExamSheet } from "@/components/owner/RenameExamSheet";
import { EditFileSheet } from "@/components/owner/EditFileSheet";
import { SectionsSheet } from "@/components/owner/SectionsSheet";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SlideSwitch } from "@/components/SlideSwitch";
import { plural } from "@/lib/counts";
import { sectionEmpty, sectionHeading, sectionTitle } from "@/lib/sections";
import type { Section } from "@/lib/types";

export type OwnerFile = { id: string; sectionId: string; title: string; pageCount: number };
export type OwnerExam = { id: string; title: string; questionCount: number; timeLimitMinutes: number };

// Figma A2 "Admin course hub": the student hub, plus an Add file button and a trash button
// on every file. Every course has its own tabs: the settings button beside them opens the
// sheet where sections are added and deleted. The Mock exams tab lists the course's exams
// (Figma "Admin mock exams") and opens the Add mock exam sheet.
export function CourseFiles({
  course,
  sections,
  files,
  exams,
  quizzes,
}: {
  course: { id: string; slug: string; code: string | null; name: string };
  sections: Section[];
  files: OwnerFile[];
  exams: OwnerExam[];
  quizzes: OwnerExam[];
}) {
  const o = en.owner;
  const [picked, setPicked] = useState(sections[0]?.id ?? "");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<OwnerFile | null>(null);
  const [editing, setEditing] = useState<OwnerFile | null>(null);
  const [managing, setManaging] = useState(false);
  const [addingExam, setAddingExam] = useState(false);
  const [deletingExam, setDeletingExam] = useState<OwnerExam | null>(null);
  const [addingQuiz, setAddingQuiz] = useState(false);
  const [deletingQuiz, setDeletingQuiz] = useState<OwnerExam | null>(null);
  const [renaming, setRenaming] = useState<{ exam: OwnerExam; kind: "exam" | "exercise" } | null>(null);
  const [removingSection, setRemovingSection] = useState<Section | null>(null);

  // If the open tab was just deleted, show the first one that is left.
  const active = sections.find((section) => section.id === picked) ?? sections[0];
  // Mock exams and Exercises only hold quizzes. Students print those themselves, so there are no PDFs to upload.
  const uploadable = sections.filter((section) => section.kind !== "exams" && section.kind !== "exercises");

  const fileCounts: Record<string, number> = {};
  for (const file of files) fileCounts[file.sectionId] = (fileCounts[file.sectionId] ?? 0) + 1;
  // The Mock exams tab counts its exams the way the other tabs count files.
  for (const section of sections) if (section.kind === "exams") fileCounts[section.id] = exams.length;
  // The Exercises tab holds PDFs and quizzes, so both count.
  for (const section of sections) {
    if (section.kind === "exercises") fileCounts[section.id] = (fileCounts[section.id] ?? 0) + quizzes.length;
  }

  // The Exercises tab: only quizzes, with the Add quiz button.
  function renderQuizzes(empty: { title: string; message: string }) {
    const x = o.exams;
    return (
      <>
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 break-words text-small text-fg-secondary">
            {x.quizHeading} · {plural(quizzes.length, x.countQuizOne, x.countQuiz)}
          </p>
          <button
            type="button"
            onClick={() => setAddingQuiz(true)}
            className="pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent"
          >
            <Plus />
            {x.addQuiz}
          </button>
        </div>

        {quizzes.length === 0 && (
          <EmptyState icon={<ClipboardList className="text-icon-accent" />} title={empty.title} message={empty.message} />
        )}

        {quizzes.length > 0 && (
          <ul className="flex flex-col gap-4">
            {quizzes.map((quiz, index) => (
              <li key={quiz.id} className="animate-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 min-[400px]:gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                    <ClipboardList className="text-icon-accent" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span dir="auto" className="break-words text-headline">
                      {quiz.title}
                    </span>
                    <span className="text-small text-fg-secondary">
                      {plural(quiz.questionCount, en.quiz.metaPlainOne, en.quiz.metaPlain)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => setRenaming({ exam: quiz, kind: "exercise" })}
                      aria-label={x.renameAria.replace("{title}", quiz.title)}
                      className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                    >
                      <Edit />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingQuiz(quiz)}
                      aria-label={x.deleteAria.replace("{title}", quiz.title)}
                      className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                    >
                      <Trash />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  // What one section shows. Built for any section, because while two tabs slide past each
  // other both of them are on screen.
  function renderSection(section: Section): ReactNode {
    const empty = sectionEmpty(section);

    if (section.kind === "exams") {
      const x = o.exams;
      return (
        <>
          <div className="flex items-center justify-between gap-4">
            <p className="min-w-0 break-words text-small text-fg-secondary">
              {x.heading} · {plural(exams.length, x.countOne, x.count)}
            </p>
            <button
              type="button"
              onClick={() => setAddingExam(true)}
              className="pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent"
            >
              <Plus />
              {x.add}
            </button>
          </div>

          {exams.length === 0 ? (
            <EmptyState icon={<ClipboardList className="text-icon-accent" />} title={empty.title} message={empty.message} />
          ) : (
            <ul className="flex flex-col gap-4">
              {exams.map((exam, index) => (
                <li key={exam.id} className="animate-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 min-[400px]:gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                      <ClipboardList className="text-icon-accent" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span dir="auto" className="break-words text-headline">
                        {exam.title}
                      </span>
                      <span className="text-small text-fg-secondary">
                        {(exam.questionCount === 1 ? x.metaOne : x.meta).replace("{questions}", String(exam.questionCount))}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => setRenaming({ exam, kind: "exam" })}
                        aria-label={x.renameAria.replace("{title}", exam.title)}
                        className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                      >
                        <Edit />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingExam(exam)}
                        aria-label={x.deleteAria.replace("{title}", exam.title)}
                        className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                      >
                        <Trash />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }

    if (section.kind === "exercises") return renderQuizzes(empty);

    const list = files.filter((file) => file.sectionId === section.id);
    return (
      <>
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 break-words text-small text-fg-secondary">
            {sectionHeading(section)} · {plural(list.length, o.filesOne, o.files)}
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
            icon={
              section.kind === "notes" ? (
                <FileNotes className="text-icon-accent" />
              ) : (
                <FilePdf className="text-icon-accent" />
              )
            }
            title={empty.title}
            message={empty.message}
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {list.map((file, index) => (
              <li key={file.id} className="animate-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                <div className="pressable relative flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-line-strong/40 min-[400px]:gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
                    <FilePdf className="text-icon-accent" />
                  </span>
                  <Link
                    href={`/owner/courses/${course.slug}/docs/${file.id}`}
                    className="flex min-w-0 flex-1 flex-col gap-1 after:absolute after:inset-0 after:rounded-lg"
                  >
                    <span className="break-words text-headline">{file.title}</span>
                    <span className="text-small text-fg-secondary">
                      {en.course.documentMeta.replace("{count}", String(file.pageCount))}
                    </span>
                  </Link>
                  <div className="relative z-10 flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => setEditing(file)}
                      aria-label={o.editFile.aria.replace("{title}", file.title)}
                      className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                    >
                      <Edit />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(file)}
                      aria-label={o.deleteFileAria.replace("{title}", file.title)}
                      className="pressable flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
                    >
                      <Trash />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col sm:max-w-2xl">
      <header className="flex items-center gap-4 px-6 pt-14 pb-4">
        <BackButton href="/owner" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-title">{course.name}</h1>
          {course.code && <p className="text-small text-fg-secondary">{course.code}</p>}
        </div>
      </header>

      <main className="flex flex-col gap-4 px-6 pt-2 pb-12">
        {/* The tabs, with the settings button beside them. */}
        <div className="flex items-stretch justify-center gap-2 lg:justify-start">
          <div className="min-w-0">
            {sections.length > 0 ? (
              <SegmentedControl
                kind="tabs"
                options={sections.map((section) => ({ key: section.id, label: sectionTitle(section) }))}
                value={active.id}
                onChange={setPicked}
                className="w-fit max-w-full"
              />
            ) : (
              <p className="flex h-full items-center text-small text-fg-secondary">{o.sections.noneTitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setManaging(true)}
            aria-label={o.sections.settingsAria}
            className="pressable flex w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-icon-secondary hover:border-line-strong/40 hover:text-icon"
          >
            <Settings />
          </button>
        </div>

        {!active ? (
          <EmptyState
            icon={<FilePdf className="text-icon-accent" />}
            title={o.sections.noneTitle}
            message={o.sections.noneMessage}
            action={
              <button
                type="button"
                onClick={() => setManaging(true)}
                className="pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-button bg-accent px-4 text-label text-fg-on-accent"
              >
                <Settings />
                {o.sections.edit}
              </button>
            }
          />
        ) : (
          <SlideSwitch
            activeKey={active.id}
            order={sections.map((section) => section.id)}
            render={(key) => {
              const section = sections.find((candidate) => candidate.id === key);
              return section ? renderSection(section) : null;
            }}
            panelClassName="flex flex-col gap-4"
          />
        )}
      </main>

      {adding && active && uploadable.length > 0 && (
        <AddFileSheet
          courseId={course.id}
          sections={uploadable}
          initialSectionId={uploadable.some((section) => section.id === active.id) ? active.id : uploadable[0].id}
          onClose={() => setAdding(false)}
        />
      )}
      {editing && (
        <EditFileSheet
          file={{ id: editing.id, courseId: course.id, sectionId: editing.sectionId, title: editing.title }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && active && (
        <DeleteFileDialog file={deleting} sectionLabel={sectionTitle(active)} onClose={() => setDeleting(null)} />
      )}
      {addingExam && <AddExamSheet courseId={course.id} onClose={() => setAddingExam(false)} />}
      {deletingExam && <DeleteExamDialog exam={deletingExam} onClose={() => setDeletingExam(null)} />}
      {addingQuiz && <AddExamSheet courseId={course.id} kind="exercise" onClose={() => setAddingQuiz(false)} />}
      {deletingQuiz && <DeleteExamDialog exam={deletingQuiz} kind="exercise" onClose={() => setDeletingQuiz(null)} />}
      {renaming && <RenameExamSheet exam={renaming.exam} kind={renaming.kind} onClose={() => setRenaming(null)} />}
      {managing && (
        <SectionsSheet
          courseId={course.id}
          sections={sections}
          fileCounts={fileCounts}
          onDelete={setRemovingSection}
          onClose={() => setManaging(false)}
        />
      )}
      {removingSection && (
        <DeleteSectionDialog
          section={removingSection}
          fileCount={fileCounts[removingSection.id] ?? 0}
          onClose={() => setRemovingSection(null)}
        />
      )}
    </div>
  );
}
