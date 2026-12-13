import "server-only";
import { cache } from "react";
import { supabase } from "@/lib/supabase";
import type { Category, Course, Material } from "@/lib/types";

// The database calls this category "exercise"; the site's tab and Phase 1 code say "exercises".
const fromDb = (category: string): Category => (category === "exercise" ? "exercises" : (category as Category));
export const toDbCategory = (category: Category) => (category === "exercises" ? "exercise" : category);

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

export type Catalog = { courses: Course[]; materials: Material[] };

// Every course and every file. Student pages call this while the site is being built (or when
// an admin change refreshes a page), never while a student is browsing. `cache` makes sure one
// page that asks several times only reads the database once.
export const getCatalog = cache(async (): Promise<Catalog> => {
  const db = supabase();

  const [courseRows, materialRows] = await Promise.all([
    fetchAll<{ id: string; slug: string; code: string | null; name: string }>("courses", (from, to) =>
      db.from("courses").select("id, slug, code, name").order("created_at").order("id").range(from, to),
    ),
    fetchAll<{
      id: string;
      course_id: string;
      category: string;
      title: string;
      r2_key: string;
      page_count: number;
    }>("materials", (from, to) =>
      db
        .from("materials")
        .select("id, course_id, category, title, r2_key, page_count")
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
  ]);

  return {
    courses: courseRows.map((row) => ({ id: row.id, slug: row.slug, code: row.code, name: row.name })),
    materials: materialRows.map((row) => ({
      id: row.id,
      courseId: row.course_id,
      category: fromDb(row.category),
      title: row.title,
      r2Key: row.r2_key,
      pageCount: row.page_count,
    })),
  };
});

export const materialsOf = (catalog: Catalog, courseId: string) =>
  catalog.materials.filter((material) => material.courseId === courseId);

export const findCourse = (catalog: Catalog, slug: string) => catalog.courses.find((course) => course.slug === slug);

// A file, but only when it really belongs to the course in the address.
export function findMaterial(catalog: Catalog, slug: string, id: string) {
  const course = findCourse(catalog, slug);
  const material = course && catalog.materials.find((m) => m.id === id && m.courseId === course.id);
  return course && material ? { course, material } : undefined;
}
