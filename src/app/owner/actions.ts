"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionError, ActionResult } from "@/lib/action-result";
import { examFileSchema, isPublishable } from "@/lib/exam-schema";
import { MAX_EXAM_TITLE, MAX_EXAMS_PER_COURSE, MAX_SECTION_NAME, MAX_SECTIONS_PER_COURSE, MAX_TIME_LIMIT_MINUTES } from "@/lib/limits";
import { isOwner } from "@/lib/owner-session";
import { deleteObjects, inspectUpload, MAX_PDF_BYTES, newPdfKey, PDF_KEY_PATTERN, presignPdfUpload } from "@/lib/r2";
import { BUILT_IN_KINDS, dbCategoryOf, isSectionKind, toDbKind } from "@/lib/sections";
import { slugify, UUID_PATTERN } from "@/lib/slug";
import { supabase } from "@/lib/supabase";

// Everything the owner can change goes through this file. Anyone on the internet can call a
// server action, so EVERY action starts by checking the signed owner cookie, then checks its input.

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

      const inserted = await db.from("courses").insert({ slug, code: code || null, name }).select("id").single();
      if (!inserted.error) {
        // A new course starts with the four standard sections; the owner can change them afterwards.
        const sections = await db.from("course_sections").insert(
          BUILT_IN_KINDS.map((kind, position) => ({ course_id: inserted.data.id, kind: toDbKind(kind), position })),
        );
        if (sections.error) {
          await db.from("courses").delete().eq("id", inserted.data.id); // don't leave a course with no tabs behind
          throw sections.error;
        }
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
  sectionId: string;
  size: number;
}): Promise<ActionResult<{ url: string; key: string }>> {
  if (!(await isOwner())) return fail("unauthorized");
  if (
    !isUuid(input?.courseId) ||
    !isUuid(input?.sectionId) ||
    !Number.isInteger(input.size) ||
    input.size <= 0 ||
    input.size > MAX_PDF_BYTES
  ) {
    return fail("invalid");
  }

  try {
    // The section must belong to this course, and mock exams and exercises don't take PDFs.
    const section = await supabase()
      .from("course_sections")
      .select("id, kind")
      .eq("id", input.sectionId)
      .eq("course_id", input.courseId)
      .maybeSingle();
    if (section.error) throw section.error;
    if (!section.data) return fail("not_found");
    if (section.data.kind === "exams" || section.data.kind === "exercise") return fail("invalid");

    const key = newPdfKey();
    return { ok: true, key, url: await presignPdfUpload(key, input.size) };
  } catch (cause) {
    return fail("failed", cause);
  }
}

// Step 2: the file is in R2. Check it really is there and really is a PDF, then list it.
export async function finishUpload(input: {
  courseId: string;
  sectionId: string;
  key: string;
  title: string;
  pageCount: number;
}): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");

  const title = cleanText(input?.title);
  if (
    !isUuid(input?.courseId) ||
    !isUuid(input?.sectionId) ||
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
    const section = await supabase()
      .from("course_sections")
      .select("id, kind")
      .eq("id", input.sectionId)
      .eq("course_id", input.courseId)
      .maybeSingle();
    if (section.error) throw section.error;
    if (!section.data) return fail("not_found");
    if (section.data.kind === "exams" || section.data.kind === "exercise") return fail("invalid");

    const found = await inspectUpload(input.key);
    if (!found) return fail("not_found");

    if (!found.isPdf || found.size > MAX_PDF_BYTES) {
      await deleteObjects([input.key]);
      return fail("invalid");
    }

    const inserted = await supabase().from("materials").insert({
      course_id: input.courseId,
      section_id: input.sectionId,
      category: dbCategoryOf(section.data.kind),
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

// Rename a file and/or swap in a new PDF, keeping it in the same course and section.
// A new PDF goes through the same steps as an upload (createUpload, then the browser puts it in R2),
// and arrives here as `replacement`. The old PDF is removed from R2 only after the swap worked.
export async function updateMaterial(input: {
  materialId: string;
  title: string;
  replacement?: { key: string; pageCount: number };
}): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");

  const title = cleanText(input?.title);
  const replacement = input?.replacement;
  if (
    !isUuid(input?.materialId) ||
    !title ||
    title.length > 200 ||
    (replacement !== undefined &&
      (typeof replacement?.key !== "string" ||
        !PDF_KEY_PATTERN.test(replacement.key) ||
        !Number.isInteger(replacement.pageCount) ||
        replacement.pageCount < 1 ||
        replacement.pageCount > 5000))
  ) {
    return fail("invalid");
  }

  try {
    const db = supabase();
    const current = await db.from("materials").select("id, r2_key").eq("id", input.materialId).maybeSingle();
    if (current.error) throw current.error;

    if (!current.data) {
      if (replacement) await deleteObjects([replacement.key]).catch(() => undefined); // nothing to attach it to
      return fail("not_found");
    }

    if (!replacement) {
      const renamed = await db.from("materials").update({ title }).eq("id", input.materialId);
      if (renamed.error) throw renamed.error;
      refreshStudentPages();
      return { ok: true };
    }

    // The new file must be a fresh upload, never the name of a file that is already in use.
    const inUse = await db.from("materials").select("id").eq("r2_key", replacement.key).limit(1);
    if (inUse.error) throw inUse.error;
    if ((inUse.data ?? []).length > 0) return fail("invalid");

    const found = await inspectUpload(replacement.key);
    if (!found) return fail("not_found");
    if (!found.isPdf || found.size > MAX_PDF_BYTES) {
      await deleteObjects([replacement.key]);
      return fail("invalid");
    }

    const swapped = await db
      .from("materials")
      .update({ title, r2_key: replacement.key, page_count: replacement.pageCount })
      .eq("id", input.materialId);
    if (swapped.error) {
      await deleteObjects([replacement.key]).catch(() => undefined);
      throw swapped.error;
    }

    // Students already see the new PDF. Now the old one can go; if that fails it is just a leftover.
    try {
      await deleteObjects([current.data.r2_key]);
    } catch (cause) {
      console.error("File replaced, but the old PDF could not be removed from R2:", describe(cause));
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

/* ---------- Sections (the tabs of one course) ---------- */

// Adds one of the standard sections back, or a custom one with the owner's own name.
export async function addSection(input: { courseId: string; kind: string; name?: string }): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (!isUuid(input?.courseId) || !isSectionKind(input.kind)) return fail("invalid");

  const custom = input.kind === "custom";
  const name = custom ? cleanText(input.name) : null;
  if (custom && (!name || name.length > MAX_SECTION_NAME)) return fail("invalid");

  try {
    const db = supabase();
    const existing = await db.from("course_sections").select("kind, name, position").eq("course_id", input.courseId);
    if (existing.error) throw existing.error;
    const rows = (existing.data ?? []) as { kind: string; name: string | null; position: number }[];

    if (rows.length >= MAX_SECTIONS_PER_COURSE) return fail("limit");
    const kind = toDbKind(input.kind);
    const duplicate = custom
      ? rows.some((row) => row.kind === "custom" && row.name?.toLowerCase() === name?.toLowerCase())
      : rows.some((row) => row.kind === kind);
    if (duplicate) return fail("exists");

    // New sections go at the end of the course's tabs.
    const position = rows.reduce((highest, row) => Math.max(highest, row.position), -1) + 1;
    const inserted = await db.from("course_sections").insert({ course_id: input.courseId, kind, name, position });
    if (inserted.error) {
      if (inserted.error.code === "23505") return fail("exists"); // two taps at once
      if (inserted.error.code === "23503") return fail("not_found"); // the course is gone
      throw inserted.error;
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

// Removes a section from its course, together with every file in it (also from R2).
export async function deleteSection(input: { sectionId: string }): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (!isUuid(input?.sectionId)) return fail("invalid");

  try {
    const db = supabase();
    const section = await db.from("course_sections").select("id, kind, course_id").eq("id", input.sectionId).maybeSingle();
    if (section.error) throw section.error;
    if (!section.data) return fail("not_found");

    // Database first, so students stop seeing it straight away.
    const files = await db.from("materials").delete().eq("section_id", input.sectionId).select("r2_key");
    if (files.error) throw files.error;

    // Mock exams and exercise quizzes belong to the course, not to a section row, so removing their tab removes them too.
    if (section.data.kind === "exams" || section.data.kind === "exercise") {
      const quizzes = await db
        .from("exams")
        .delete()
        .eq("course_id", section.data.course_id)
        .eq("kind", section.data.kind === "exams" ? "exam" : "exercise");
      if (quizzes.error) throw quizzes.error;
    }

    const removed = await db.from("course_sections").delete().eq("id", input.sectionId);
    if (removed.error) throw removed.error;

    // Then the PDFs in R2. If this fails the files are just unreachable leftovers; nobody sees them.
    try {
      await deleteObjects((files.data ?? []).map((row: { r2_key: string }) => row.r2_key));
    } catch (cause) {
      console.error("Section deleted, but some files could not be removed from R2:", describe(cause));
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

/* ---------- Mock exams and exercise quizzes ---------- */

// Saves a checked quiz and makes it visible to students. `kind` says where it goes: "exam" is a
// mock exam, "exercise" is a quiz in the Exercises tab. The owner's browser already checked the
// file, but the server never trusts the browser: it checks everything again, and also refuses
// any quiz that still has a question without a known right answer.
export async function publishExam(input: {
  courseId: string;
  kind: "exam" | "exercise";
  title: string;
  timeLimitMinutes: number;
  passMark: number;
  questions: unknown;
}): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (
    !isUuid(input?.courseId) ||
    (input.kind !== "exam" && input.kind !== "exercise") ||
    !Number.isInteger(input.timeLimitMinutes) ||
    input.timeLimitMinutes < 1 ||
    input.timeLimitMinutes > MAX_TIME_LIMIT_MINUTES ||
    !Number.isInteger(input.passMark) ||
    input.passMark < 0 ||
    input.passMark > 100
  ) {
    return fail("invalid");
  }

  const parsed = examFileSchema.safeParse({ title: cleanText(input.title), questions: input.questions });
  if (!parsed.success || !isPublishable(parsed.data.questions)) return fail("invalid");
  const exam = parsed.data;

  try {
    const db = supabase();

    // The course must still have the tab this goes in: Mock exams, or Exercises.
    const section = await db
      .from("course_sections")
      .select("id")
      .eq("course_id", input.courseId)
      .eq("kind", input.kind === "exam" ? "exams" : "exercise")
      .maybeSingle();
    if (section.error) throw section.error;
    if (!section.data) return fail("not_found");

    const existing = await db
      .from("exams")
      .select("id", { count: "exact", head: true })
      .eq("course_id", input.courseId)
      .eq("kind", input.kind);
    if (existing.error) throw existing.error;
    if ((existing.count ?? 0) >= MAX_EXAMS_PER_COURSE) return fail("exam_limit");

    // Every question gets its permanent ID now. It never changes afterwards.
    const questions = exam.questions.map((question) => ({ id: randomUUID(), ...question }));

    const inserted = await db.from("exams").insert({
      course_id: input.courseId,
      kind: input.kind,
      title: exam.title,
      time_limit_minutes: input.timeLimitMinutes,
      pass_mark: input.passMark,
      published: true,
      questions,
    });
    if (inserted.error) {
      if (inserted.error.code === "23503") return fail("not_found"); // the course is gone
      throw inserted.error;
    }

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

// Changes the name students see, for a mock exam or an exercise quiz. The questions are untouched.
export async function renameExam(input: { examId: string; title: string }): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");

  const title = cleanText(input?.title);
  if (!isUuid(input?.examId) || !title || title.length > MAX_EXAM_TITLE) return fail("invalid");

  try {
    const renamed = await supabase().from("exams").update({ title }).eq("id", input.examId).select("id");
    if (renamed.error) throw renamed.error;
    if (!renamed.data || renamed.data.length === 0) return fail("not_found");

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}

export async function deleteExam(input: { examId: string }): Promise<ActionResult> {
  if (!(await isOwner())) return fail("unauthorized");
  if (!isUuid(input?.examId)) return fail("invalid");

  try {
    const removed = await supabase().from("exams").delete().eq("id", input.examId).select("id");
    if (removed.error) throw removed.error;
    if (!removed.data || removed.data.length === 0) return fail("not_found");

    refreshStudentPages();
    return { ok: true };
  } catch (cause) {
    return fail("failed", cause);
  }
}
