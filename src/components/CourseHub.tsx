import en from "@messages/en.json";
import { BackButton } from "@/components/BackButton";
import { CourseTabs, type TabKey } from "@/components/CourseTabs";
import { MenuButton } from "@/components/DesktopShell";
import { PdfPrefetch } from "@/components/PdfPrefetch";
import { DocumentRow } from "@/components/DocumentRow";
import { EmptyState } from "@/components/EmptyState";
import { FileNotes, FilePdf } from "@/components/icons";
import { itemsLabel } from "@/lib/counts";
import type { Course, Material } from "@/lib/types";

const tabKeys: TabKey[] = ["material", "exercises", "notes", "exams"];

function Panel({ course, materials, tab }: { course: Course; materials: Material[]; tab: TabKey }) {
  // Mock exams arrive in Phase 4, so that tab has nothing to list yet.
  const docs = tab === "exams" ? [] : materials.filter((material) => material.category === tab);

  if (docs.length === 0) {
    const empty = en.course.empty[tab];
    const icon =
      tab === "material" || tab === "exercises" ? (
        <FilePdf className="text-icon-accent" />
      ) : (
        <FileNotes className="text-icon-accent" />
      );
    return <EmptyState icon={icon} title={empty.title} message={empty.message} />;
  }

  return (
    <>
      <p className="text-small text-fg-secondary">
        {en.course.sections[tab]} · {itemsLabel(docs.length)}
      </p>
      {/* One column on phones. On desktop the rows sit in a grid, as many 432px columns as fit. */}
      <ul className="grid gap-4 lg:grid-cols-[repeat(auto-fill,27rem)]">
        {docs.map((doc, index) => (
          <li
            key={doc.id}
            className="animate-enter"
            style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
          >
            <DocumentRow material={doc} courseSlug={course.slug} />
          </li>
        ))}
      </ul>
    </>
  );
}

// A course's title and its four tabs. Used by the course page on every screen size,
// and by the home page on desktop, where the first course is open beside the drawer.
export function CourseHub({ course, materials }: { course: Course; materials: Material[] }) {
  const tabs = tabKeys.map((key) => ({
    key,
    label: en.tabs[key],
    panel: <Panel course={course} materials={materials} tab={key} />,
  }));

  return (
    <div className="mx-auto flex max-w-md flex-col lg:max-w-none">
      <header className="flex items-center gap-4 px-6 pt-14 pb-4 lg:gap-6 lg:p-12 lg:pb-8">
        <BackButton className="lg:hidden" />
        <MenuButton />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-title lg:font-serif lg:text-display">{course.name}</h1>
          {course.code && <p className="text-small text-fg-secondary lg:text-body">{course.code}</p>}
        </div>
      </header>
      <main className="flex flex-col gap-4 px-6 pt-2 pb-6 lg:gap-8 lg:px-12 lg:pt-0 lg:pb-12">
        <CourseTabs tabs={tabs} />
        <PdfPrefetch />
      </main>
    </div>
  );
}
