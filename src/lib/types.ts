// Shapes shared by student pages, owner pages and the data layer. No server code in here,
// so browser files can import these types freely.
export type Category = "material" | "exercises" | "notes";

export type Course = {
  id: string;
  slug: string;
  code: string | null;
  name: string;
};

export type Material = {
  id: string;
  courseId: string;
  category: Category;
  title: string;
  // The file's name in the R2 bucket, like "3f2c…-….pdf".
  r2Key: string;
  pageCount: number;
};
