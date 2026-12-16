import type { Metadata } from "next";
import { notFound } from "next/navigation";
import en from "@messages/en.json";
import { CourseHub } from "@/components/CourseHub";
import { CoursesDrawer } from "@/components/CoursesDrawer";
import { DesktopShell } from "@/components/DesktopShell";
import { examsOf, findCourse, getCatalog, materialsOf, sectionsOf } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

// Courses that exist at build time are pre-built. A course the owner adds later is built the
// first time someone opens it (dynamicParams stays on), so no redeploy is needed.
export async function generateStaticParams() {
  const { courses } = await getCatalog();
  return courses.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = findCourse(await getCatalog(), slug);
  return { title: course ? `${course.name} · ${en.app.name}` : en.app.name };
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const course = findCourse(catalog, slug);
  if (!course) notFound();

  return (
    <DesktopShell drawer={<CoursesDrawer catalog={catalog} activeSlug={course.slug} />}>
      <CourseHub
        course={course}
        sections={sectionsOf(catalog, course.id)}
        materials={materialsOf(catalog, course.id)}
        exams={examsOf(catalog, course.id)}
      />
    </DesktopShell>
  );
}
