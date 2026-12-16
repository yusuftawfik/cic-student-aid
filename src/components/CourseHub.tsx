import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import { CourseTabs } from "@/components/CourseTabs";
import { MenuButton } from "@/components/DesktopShell";
import { PdfPrefetch } from "@/components/PdfPrefetch";
import { DocumentRow } from "@/components/DocumentRow";
import { EmptyState } from "@/components/EmptyState";
import { ExamList } from "@/components/ExamList";
import { FileNotes, FilePdf } from "@/components/icons";
import { itemsLabel } from "@/lib/counts";
import { sectionEmpty, sectionHeading, sectionTitle } from "@/lib/sections";
import type { Course, Exam, Material, Section } from "@/lib/types";

function Panel({
  course,
  materials,
  exams,
  section,
}: {
  course: Course;
  materials: Material[];
  exams: Exam[];
  section: Section;
}) {
  // The Mock exams tab lists quizzes (the owner's exams), not PDFs.
  const mockExams = exams.filter((exam) => exam.kind === "exam");
  if (section.kind === "exams" && mockExams.length > 0) return <ExamList courseSlug={course.slug} exams={mockExams} />;

  const docs = section.kind === "exams" ? [] : materials.filter((material) => material.sectionId === section.id);
  // The Exercises tab shows its interactive quizzes first, then its PDFs.
  const quizzes = section.kind === "exercises" ? exams.filter((exam) => exam.kind === "exercise") : [];

  if (docs.length === 0 && quizzes.length === 0) {
    const empty = sectionEmpty(section);
    const icon =
      section.kind === "notes" || section.kind === "exams" ? (
        <FileNotes className="text-icon-accent" />
      ) : (
        <FilePdf className="text-icon-accent" />
      );
    return <EmptyState icon={icon} title={empty.title} message={empty.message} />;
  }

  return (
    <>
      {quizzes.length > 0 && <ExamList courseSlug={course.slug} exams={quizzes} kind="exercise" />}
      {docs.length > 0 && (
        <>
      <p className="text-small text-fg-secondary">
        {sectionHeading(section)} · {itemsLabel(docs.length)}
      </p>
      {/* One column on phones. On desktop the rows sit in a grid, as many 432px columns as fit. */}
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-[repeat(auto-fill,27rem)]">
        {docs.map((doc, index) => (
          <li
            key={doc.id}
            className="animate-enter min-w-0"
            style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
          >
            <DocumentRow material={doc} courseSlug={course.slug} />
          </li>
        ))}
      </ul>
        </>
      )}
    </>
  );
}

// A course's title and its tabs. Every course has its own tabs (the owner picks them).
// Used by the course page on every screen size, and by the home page on desktop,
// where the first course is open beside the drawer.
export function CourseHub({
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
  const tabs = sections.map((section) => ({
    key: section.id,
    label: sectionTitle(section),
    panel: <Panel course={course} materials={materials} exams={exams} section={section} />,
  }));

  return (
    <div className="mx-auto flex max-w-md flex-col sm:max-w-2xl lg:max-w-none">
      <header className="flex items-center gap-4 px-6 pt-14 pb-4 lg:gap-6 lg:p-12 lg:pb-8">
        <BackButton className="lg:hidden" />
        <MenuButton />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-title lg:font-serif lg:text-display">{course.name}</h1>
          {course.code && <p className="text-small text-fg-secondary lg:text-body">{course.code}</p>}
        </div>
      </header>
      <main className="flex flex-col gap-4 px-6 pt-2 pb-6 lg:gap-8 lg:px-12 lg:pt-0 lg:pb-12">
        {tabs.length > 0 ? (
          <CourseTabs tabs={tabs} />
        ) : (
          <EmptyState
            icon={<FilePdf className="text-icon-accent" />}
            title={en.course.noSections.title}
            message={en.course.noSections.message}
          />
        )}
        <PdfPrefetch />
      </main>
    </div>
  );
}
