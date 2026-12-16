import "server-only";
import { cache } from "react";
import { fromDbKind } from "@/lib/sections";
import { toQuizQuestions, type QuizQuestion } from "@/lib/quiz";
import { supabase } from "@/lib/supabase";
import type { Course, Exam, ExamKind, Material, Section } from "@/lib/types";

type Page = { data: unknown[] | null; error: { message: string } | null };

// Supabase hands back at most 1000 rows per request, so keep asking until a page comes back short.
async function fetchAll<T>(table: string, page: (from: number, to: number) => PromiseLike<Page>) {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

export type Catalog = { courses: Course[]; sections: Section[]; materials: Material[]; exams: Exam[] };

// Published mock exams, without their questions (a long exam is big, and only the pages that run it need it).
// If this read fails it throws like the others: a build that can't read exams must not go live,
// and a page refresh that fails keeps showing the last good page.
async function readExams(db: ReturnType<typeof supabase>): Promise<Exam[]> {
  const rows = await fetchAll<{
    id: string;
    course_id: string;
    kind: string;
    title: string;
    time_limit_minutes: number;
    pass_mark: number;
    question_count: number;
  }>("exams", (from, to) =>
    db
      .from("exams")
      .select("id, course_id, kind, title, time_limit_minutes, pass_mark, question_count")
      .eq("published", true)
      .order("created_at")
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    id: row.id,
    courseId: row.course_id,
    kind: row.kind === "exercise" ? "exercise" : "exam",
    title: row.title,
    timeLimitMinutes: row.time_limit_minutes,
    passMark: row.pass_mark,
    questionCount: row.question_count,
  }));
}

// Every course, every course's sections and every file. Student pages call this while the site is
// being built (or when an admin change refreshes a page), never while a student is browsing.
// `cache` makes sure one page that asks several times only reads the database once.
export const getCatalog = cache(async (): Promise<Catalog> => {
  const db = supabase();

  const [courseRows, sectionRows, materialRows] = await Promise.all([
    fetchAll<{ id: string; slug: string; code: string | null; name: string }>("courses", (from, to) =>
      db.from("courses").select("id, slug, code, name").order("created_at").order("id").range(from, to),
    ),
    fetchAll<{ id: string; course_id: string; kind: string; name: string | null }>("course_sections", (from, to) =>
      db
        .from("course_sections")
        .select("id, course_id, kind, name")
        .order("position")
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    fetchAll<{
      id: string;
      course_id: string;
      section_id: string | null;
      category: string | null;
      title: string;
      r2_key: string;
      page_count: number;
    }>("materials", (from, to) =>
      db
        .from("materials")
        .select("id, course_id, section_id, category, title, r2_key, page_count")
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
  ]);

  const exams = await readExams(db);

  const sections: Section[] = sectionRows.map((row) => ({
    id: row.id,
    courseId: row.course_id,
    kind: fromDbKind(row.kind),
    name: row.name,
  }));

  // A file uploaded by the older code, in the moment between the database change and this code
  // going live, has no section yet. It still has its old category, so find the matching section.
  const byKind = new Map(sections.map((section) => [`${section.courseId}:${section.kind}`, section.id]));

  const materials: Material[] = [];
  for (const row of materialRows) {
    const sectionId = row.section_id ?? (row.category ? byKind.get(`${row.course_id}:${fromDbKind(row.category)}`) : undefined);
    if (!sectionId) continue; // belongs to a section that no longer exists
    materials.push({
      id: row.id,
      courseId: row.course_id,
      sectionId,
      title: row.title,
      r2Key: row.r2_key,
      pageCount: row.page_count,
    });
  }

  return {
    courses: courseRows.map((row) => ({ id: row.id, slug: row.slug, code: row.code, name: row.name })),
    sections,
    materials,
    exams,
  };
});

export const materialsOf = (catalog: Catalog, courseId: string) =>
  catalog.materials.filter((material) => material.courseId === courseId);

// A course's exams. Say "exam" for the mock exams, "exercise" for the Exercises tab's quizzes, or
// leave it out for both.
export const examsOf = (catalog: Catalog, courseId: string, kind?: ExamKind) =>
  catalog.exams.filter((exam) => exam.courseId === courseId && (kind === undefined || exam.kind === kind));

export const sectionsOf = (catalog: Catalog, courseId: string) =>
  catalog.sections.filter((section) => section.courseId === courseId);

export const findCourse = (catalog: Catalog, slug: string) => catalog.courses.find((course) => course.slug === slug);

// A file, but only when it really belongs to the course in the address.
export function findMaterial(catalog: Catalog, slug: string, id: string) {
  const course = findCourse(catalog, slug);
  const material = course && catalog.materials.find((m) => m.id === id && m.courseId === course.id);
  const section = material && catalog.sections.find((s) => s.id === material.sectionId);
  return course && material && section ? { course, material, section } : undefined;
}

// An exam, but only when it really belongs to the course in the address.
export function findExam(catalog: Catalog, slug: string, id: string) {
  const course = findCourse(catalog, slug);
  const exam = course && catalog.exams.find((e) => e.id === id && e.courseId === course.id);
  return course && exam ? { course, exam } : undefined;
}

// The questions of one published exam, for its quiz page. Like the catalog, this is read while the
// page is being built (or refreshed after an owner change), never while a student is answering.
export const getExamQuestions = cache(async (examId: string): Promise<QuizQuestion[]> => {
  const { data, error } = await supabase()
    .from("exams")
    .select("questions")
    .eq("id", examId)
    .eq("published", true)
    .maybeSingle();
  if (error) throw new Error(`Could not read exam questions: ${error.message}`);
  return toQuizQuestions(data?.questions);
});
