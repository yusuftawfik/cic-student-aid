import type { Metadata } from "next";
import { notFound } from "next/navigation";
import en from "@messages/en.json";
import { CountVisit } from "@/components/CountVisit";
import { QuizRunner } from "@/components/QuizRunner";
import { findExam, getCatalog, getExamQuestions } from "@/lib/data";

type Props = { params: Promise<{ slug: string; examId: string }> };

// Exams that exist at build time are pre-built. One the owner publishes later is built the first
// time someone opens it (dynamicParams stays on), so no redeploy is needed.
export async function generateStaticParams() {
  const { courses, exams } = await getCatalog();
  return exams.flatMap((exam) => {
    const course = courses.find((c) => c.id === exam.courseId);
    return course ? [{ slug: course.slug, examId: exam.id }] : [];
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, examId } = await params;
  const found = findExam(await getCatalog(), slug, examId);
  return { title: found ? `${found.exam.title} · ${en.app.name}` : en.app.name };
}

// One exam on one page. The questions (with their answers) are part of the pre-built page,
// so answering and grading never talk to the server.
export default async function ExamPage({ params }: Props) {
  const { slug, examId } = await params;
  const found = findExam(await getCatalog(), slug, examId);
  if (!found) notFound();

  const questions = await getExamQuestions(found.exam.id);
  if (questions.length === 0) notFound();

  return (
    <>
      <QuizRunner
        examId={found.exam.id}
        courseSlug={found.course.slug}
        title={found.exam.title}
        passMark={found.exam.passMark}
        showPass={found.exam.kind === "exam"}
        questions={questions}
      />
      <CountVisit />
    </>
  );
}
