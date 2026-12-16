import en from "@messages/en.json";
import { CourseCard } from "@/components/CourseCard";
import { CourseHub } from "@/components/CourseHub";
import { CoursesDrawer } from "@/components/CoursesDrawer";
import { DesktopShell } from "@/components/DesktopShell";
import { EmptyState } from "@/components/EmptyState";
import { FooterLinks } from "@/components/FooterLinks";
import { FilePdf } from "@/components/icons";
import { examsOf, getCatalog, materialsOf, sectionsOf } from "@/lib/data";

// Built ahead of time from the database. When the owner changes something, this page is
// marked out of date and rebuilt on the next visit, so students never wait on the database.
export default async function Home() {
  const catalog = await getCatalog();
  const { courses } = catalog;

  // No courses yet (a brand new site): one friendly message instead of an empty list.
  if (courses.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col sm:max-w-2xl">
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={<FilePdf className="text-icon-accent" />}
            title={en.courses.empty.title}
            message={en.courses.empty.message}
          />
        </div>
        <FooterLinks />
      </main>
    );
  }

  const first = courses[0];

  return (
    <>
      {/* Phones and tablets: the list of courses. */}
      <div className="mx-auto flex max-w-md flex-col sm:max-w-2xl lg:hidden">
        <header className="flex flex-col gap-1 px-6 pt-14 pb-4">
          <h1 className="truncate font-serif text-display">{en.courses.title}</h1>
          <p className="text-body text-fg-secondary">
            {en.courses.enrolled.replace("{count}", String(courses.length))}
          </p>
        </header>
        <main className="px-6 pt-2 pb-6">
          <ul className="flex flex-col gap-4">
            {courses.map((course, index) => (
              <li
                key={course.slug}
                className="animate-enter"
                style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
              >
                <CourseCard
                  course={course}
                  sections={sectionsOf(catalog, course.id)}
                  materials={materialsOf(catalog, course.id)}
                  exams={examsOf(catalog, course.id)}
                />
              </li>
            ))}
          </ul>
        </main>
        <FooterLinks />
      </div>
      {/* Desktop: the drawer with the first course already open (Figma D1). */}
      <div className="hidden lg:block">
        <DesktopShell drawer={<CoursesDrawer catalog={catalog} activeSlug={first.slug} />}>
          <CourseHub
            course={first}
            sections={sectionsOf(catalog, first.id)}
            materials={materialsOf(catalog, first.id)}
            exams={examsOf(catalog, first.id)}
          />
        </DesktopShell>
      </div>
    </>
  );
}
