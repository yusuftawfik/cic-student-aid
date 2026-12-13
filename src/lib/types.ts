// Shapes shared by student pages, owner pages and the data layer. No server code in here,
// so browser files can import these types freely.

// The four standard tabs, plus "custom" for a tab the owner named themselves.
export type SectionKind = "material" | "exercises" | "notes" | "exams" | "custom";

export type Course = {
  id: string;
  slug: string;
  code: string | null;
  name: string;
};

// One tab of one course. Every course has its own list.
export type Section = {
  id: string;
  courseId: string;
  kind: SectionKind;
  // Only custom sections have a name. The standard ones are named by the site (and translated).
  name: string | null;
};

export type Material = {
  id: string;
  courseId: string;
  sectionId: string;
  title: string;
  // The file's name in the R2 bucket, like "3f2c…-….pdf".
  r2Key: string;
  pageCount: number;
};
