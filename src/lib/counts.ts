import en from "@messages/en.json";
import type { Material } from "@/lib/types";

export function plural(count: number, one: string, other: string) {
  return count === 1 ? one : other.replace("{count}", String(count));
}

// Mock exams arrive in Phase 4 (they will come from the exams table). Until then no course has any.
function examCount() {
  return 0;
}

// "6 PDFs · 1 exercise · 0 mock exams", counted from the real files so it never goes stale.
export function courseSummary(materials: Material[]) {
  const c = en.counts;
  return [
    plural(materials.filter((m) => m.category === "material").length, c.pdfOne, c.pdfOther),
    plural(materials.filter((m) => m.category === "exercises").length, c.exerciseOne, c.exerciseOther),
    plural(examCount(), c.examOne, c.examOther),
  ].join(" · ");
}

// "42 items" on the owner's course list.
export function itemsLabel(count: number) {
  return plural(count, en.course.itemsOne, en.courses.items);
}
