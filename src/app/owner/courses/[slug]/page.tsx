import { notFound } from "next/navigation";
import { CourseFiles } from "@/components/owner/CourseFiles";
import { examsOf, findCourse, getCatalog, materialsOf, sectionsOf } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";

type Props = { params: Promise<{ slug: string }> };

// A course as the owner sees it. Anyone without the owner cookie gets the normal "not found" page.
export default async function OwnerCoursePage({ params }: Props) {
  if (!(await isOwner())) notFound();

  const { slug } = await params;
  const catalog = await getCatalog();
  const course = findCourse(catalog, slug);
  if (!course) notFound();

  return (
    <CourseFiles
      course={{ id: course.id, slug: course.slug, code: course.code, name: course.name }}
      sections={sectionsOf(catalog, course.id)}
      files={materialsOf(catalog, course.id).map(({ id, sectionId, title, pageCount }) => ({
        id,
        sectionId,
        title,
        pageCount,
      }))}
      exams={examsOf(catalog, course.id, "exam").map(({ id, title, questionCount, timeLimitMinutes }) => ({
        id,
        title,
        questionCount,
        timeLimitMinutes,
      }))}
      quizzes={examsOf(catalog, course.id, "exercise").map(({ id, title, questionCount, timeLimitMinutes }) => ({
        id,
        title,
        questionCount,
        timeLimitMinutes,
      }))}
    />
  );
}
