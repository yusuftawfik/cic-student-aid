import en from "@messages/en.json";
import type { Material, Section, SectionKind } from "@/lib/types";

export function plural(count: number, one: string, other: string) {
  return count === 1 ? one : other.replace("{count}", String(count));
}

// Mock exams arrive in Phase 4 (they will come from the exams table). Until then no course has any.
function examCount() {
  return 0;
}

// "6 PDFs · 1 exercise · 0 mock exams", counted from the real files so it never goes stale.
// A part only shows when the course has that section, and files in the owner's own sections
// are added up as "other files".
export function courseSummary(sections: Section[], materials: Material[]) {
  const c = en.counts;
  const idsOf = (kind: SectionKind) => new Set(sections.filter((s) => s.kind === kind).map((s) => s.id));
  const countIn = (kind: SectionKind) => {
    const ids = idsOf(kind);
    return materials.filter((m) => ids.has(m.sectionId)).length;
  };
  const has = (kind: SectionKind) => sections.some((s) => s.kind === kind);

  const parts: string[] = [];
  if (has("material")) parts.push(plural(countIn("material"), c.pdfOne, c.pdfOther));
  if (has("exercises")) parts.push(plural(countIn("exercises"), c.exerciseOne, c.exerciseOther));
  if (has("exams")) parts.push(plural(examCount(), c.examOne, c.examOther));
  const custom = countIn("custom");
  if (custom > 0) parts.push(plural(custom, c.otherFileOne, c.otherFileOther));

  // A course with none of those sections still says how much it holds.
  return parts.length > 0 ? parts.join(" · ") : plural(materials.length, c.pdfOne, c.pdfOther);
}

// "42 items" on the owner's course list.
export function itemsLabel(count: number) {
  return plural(count, en.course.itemsOne, en.courses.items);
}
