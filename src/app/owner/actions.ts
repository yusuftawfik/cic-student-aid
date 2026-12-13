"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionError, ActionResult } from "@/lib/action-result";
import { toDbCategory } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";
import { deleteObjects, inspectUpload, MAX_PDF_BYTES, newPdfKey, PDF_KEY_PATTERN, presignPdfUpload } from "@/lib/r2";
import { slugify, UUID_PATTERN } from "@/lib/slug";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/lib/types";

// Everything the owner can change goes through this file. Anyone on the internet can call a
// server action, so EVERY action starts by checking the signed owner cookie, then checks its input.

const CATEGORIES: string[] = ["material", "exercises", "notes"] satisfies Category[];
const isCategory = (value: unknown): value is Category => typeof value === "string" && CATEGORIES.includes(value);
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID_PATTERN.test(value);
const cleanText = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");

function describe(cause: unknown) {
  if (cause && typeof cause === "object" && "message" in cause) return String((cause as { message: unknown }).message);
  return String(cause);
}

// Logs what went wrong (never secrets) and hands the screen a short error code.
function fail(error: ActionError, cause?: unknown): { ok: false; error: ActionError } {
  if (cause) console.error(`Owner action failed (${error}):`, describe(cause));
  return { ok: false, error };
}

// Student pages are pre-built, so after any change they are marked out of date and
// rebuilt on their next visit. No redeploy needed.
function refreshStudentPages() {
  revalidatePath("/", "layout");
}

/* ---------- Courses ---------- */

export async function createCourse(input: { name: string; code: string }): Promise<ActionResult<{ slug: string }>> {
  if (!(await isOwner())) return fail("unauthorized");

  const name = cleanText(input?.name);
  const code = cleanText(input?.code);
  if (!name || name.length > 100 || code.length > 20) return fail("invalid");

  try {
    const db = supabase();
    const base = slugify(code || name) || "course";

    // Pick a free address ("cs-101", then "cs-101-2", ...). If two people pick at once, try again.
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await db.from("courses").select("slug").like("slug", `${base}%`);
      if (existing.error) throw existing.error;
      const taken = new Set((existing.data ?? []).map((row: { slug: string }) => row.slug));
      let slug = base;
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

      const inserted = await db.from("courses").insert({ slug, code: code || null, name });
      if (!inserted.error) {
        refreshStudentPages();
        return { ok: true, slug };
      }
      if (inserted.error.code !== "23505") throw inserted.error; // 23505 = "that address is taken"
    }
    return fail("failed");
  } catch (cause) {
    return fail("failed", cause);
  }
}

export async function deleteCourse(input: { courseId: string; confirm: string }): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (!isUuid(input?.courseId)) return fail("invalid");

  try {
    const db = supabase();
    const course = await db.from("courses").select("id, code, name").eq("id", input.courseId).maybeSingle();
    if (course.error) throw course.error;
    if (!course.data) return fail("not_found");

    // The owner has to type the course code (or its name when it has no code) to confirm.
    const expected = String(course.data.code ?? course.data.name).trim().toLowerCase();
    if (cleanText(input.confirm).toLowerCase() !== expected) return fail("invalid");

    const files = await db.from("materials").select("r2_key").eq("course_id", input.courseId);
    if (files.error) throw files.error;

    // Database first, so students stop seeing the course straight away.
    const exams = await db.from("exams").delete().eq("course_id", input.courseId);
    if (exams.error) throw exams.error;
    const materials = await db.from("materials").delete().eq("course_id", input.courseId);
    if (materials.error) throw materials.error;
    const removed = await db.from("courses").delete().eq("id", input.courseId);
    if (removed.error) throw removed.error;

    // Then the PDFs in R2. If this fails the files are just unreachable leftovers; nobody sees them.
    try {
      await deleteObjects((files.data ?? []).map((row: { r2_key: string }) => row.r2_key));
    } catch (cause) {
      console.error("Course deleted, but some files could not be removed from R2:", describe(cause));
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

/* ---------- Files ---------- */

// Step 1 of an upload: check the request and hand the browser a one-time link to put the file in R2.
export async function createUpload(input: {
  courseId: string;
  category: string;
  size: number;
}): Promise<ActionResult<{ url: string; key: string }>> {
  if (!(await isOwner())) return fail("unauthorized");
  if (
    !isUuid(input?.courseId) ||
    !isCategory(input.category) ||
    !Number.isInteger(input.size) ||
    input.size <= 0 ||
    input.size > MAX_PDF_BYTES
  ) {
    return fail("invalid");
  }

  try {
    const course = await supabase().from("courses").select("id").eq("id", input.courseId).maybeSingle();
    if (course.error) throw course.error;
    if (!course.data) return fail("not_found");

    const key = newPdfKey();
    return { ok: true, key, url: await presignPdfUpload(key, input.size) };
  } catch (cause) {
    return fail("failed", cause);
  }
}

// Step 2: the file is in R2. Check it really is there and really is a PDF, then list it.
export async function finishUpload(input: {
  courseId: string;
  category: string;
  key: string;
  title: string;
  pageCount: number;
}): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");

  const title = cleanText(input?.title);
  if (
    !isUuid(input?.courseId) ||
    !isCategory(input.category) ||
    typeof input.key !== "string" ||
    !PDF_KEY_PATTERN.test(input.key) ||
    !title ||
    title.length > 200 ||
    !Number.isInteger(input.pageCount) ||
    input.pageCount < 1 ||
    input.pageCount > 5000
  ) {
    return fail("invalid");
  }

  try {
    const found = await inspectUpload(input.key);
    if (!found) return fail("not_found");

    if (!found.isPdf || found.size > MAX_PDF_BYTES) {
      await deleteObjects([input.key]);
      return fail("invalid");
    }

    const inserted = await supabase().from("materials").insert({
      course_id: input.courseId,
      category: toDbCategory(input.category),
      title,
      r2_key: input.key,
      page_count: input.pageCount,
    });
    if (inserted.error) {
      await deleteObjects([input.key]).catch(() => undefined);
      throw inserted.error;
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

async function removeMaterial(materialId: unknown): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (!isUuid(materialId)) return fail("invalid");

  try {
    const removed = await supabase().from("materials").delete().eq("id", materialId).select("r2_key");
    if (removed.error) throw removed.error;
    if (!removed.data || removed.data.length === 0) return fail("not_found");

    try {
      await deleteObjects(removed.data.map((row: { r2_key: string }) => row.r2_key));
    } catch (cause) {
      console.error("File deleted, but it could not be removed from R2:", describe(cause));
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

// `redirectTo` is for the admin viewer: once the file is gone there is nothing left to show,
// so the server sends the owner straight back to the course.
export async function deleteMaterial(input: { materialId: string; redirectTo?: string }): Promise<ActionResult> {
  const result = await removeMaterial(input?.materialId);
  if (result.ok && typeof input.redirectTo === "string" && /^\/owner(\/[a-z0-9-]+)*$/.test(input.redirectTo)) {
    redirect(input.redirectTo);
  }
  return result;
}
