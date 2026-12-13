import en from "@messages/en.json";
import type { Section, SectionKind } from "@/lib/types";

// Helpers for a course's sections (its tabs). Safe for browser and server.

export type BuiltInKind = Exclude<SectionKind, "custom">;

// The standard tabs, in the order a new course gets them.
export const BUILT_IN_KINDS: BuiltInKind[] = ["material", "exercises", "notes", "exams"];

const ALL_KINDS: string[] = [...BUILT_IN_KINDS, "custom"];
export const isSectionKind = (value: unknown): value is SectionKind =>
  typeof value === "string" && ALL_KINDS.includes(value);

// The database calls the exercises section "exercise"; the site's code says "exercises".
export const fromDbKind = (kind: string): SectionKind => (kind === "exercise" ? "exercises" : (kind as SectionKind));
export const toDbKind = (kind: SectionKind) => (kind === "exercises" ? "exercise" : kind);

// Files in the three older sections also keep the old "category" column filled in. Custom ones have none.
export const dbCategoryOf = (dbKind: string) =>
  dbKind === "material" || dbKind === "exercise" || dbKind === "notes" ? dbKind : null;

type Labelled = Pick<Section, "kind" | "name">;

// The label on the tab itself.
export const sectionTitle = (section: Labelled) =>
  section.kind === "custom" ? (section.name ?? "") : en.tabs[section.kind];

// The small line above the list ("Student notes · 3 items").
export const sectionHeading = (section: Labelled) =>
  section.kind === "custom" ? (section.name ?? "") : en.course.sections[section.kind];

// What an empty section says.
export const sectionEmpty = (section: Labelled) =>
  section.kind === "custom" ? en.course.empty.custom : en.course.empty[section.kind];
