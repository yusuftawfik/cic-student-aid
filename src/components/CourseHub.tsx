import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import { CourseTabs } from "@/components/CourseTabs";
import { MenuButton } from "@/components/DesktopShell";
import { PdfPrefetch } from "@/components/PdfPrefetch";
import { DocumentRow } from "@/components/DocumentRow";
import { EmptyState } from "@/components/EmptyState";
import { FileNotes, FilePdf } from "@/components/icons";
import { itemsLabel } from "@/lib/counts";
import { sectionEmpty, sectionHeading, sectionTitle } from "@/lib/sections";
import type { Course, Material, Section } from "@/lib/types";

function Panel({ course, materials, section }: { course: Course; materials: Material[]; section: Section }) {
  // Mock exams arrive in Phase 4, so that tab has nothing to list yet.
  const docs = section.kind === "exams" ? [] : materials.filter((material) => material.sectionId === section.id);

  if (docs.length === 0) {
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
  );
}

// A course's title and its tabs. Every course has its own tabs (the owner picks them).
// Used by the course page on every screen size, and by the home page on desktop,
// where the first course is open beside the drawer.
export function CourseHub({
  course,
  sections,
  materials,
}: {
  course: Course;
  sections: Section[];
  materials: Material[];
}) {
  const tabs = sections.map((section) => ({
    key: section.id,
    label: sectionTitle(section),
    panel: <Panel course={course} materials={materials} section={section} />,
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
