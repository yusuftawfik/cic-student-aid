import { OwnerCourses } from "@/components/owner/OwnerCourses";
import { OwnerSignIn } from "@/components/owner/OwnerSignIn";
import { examsOf, getCatalog, materialsOf } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";
import { getVisitorCounts, type VisitorCounts } from "@/lib/stats";

// The visitor numbers are a nice-to-have. If reading them fails, the page still loads and shows
// dashes, so a counting problem can never lock the owner out of managing courses.
async function visitorCountsOrNull(): Promise<VisitorCounts | null> {
  try {
    return await getVisitorCounts();
  } catch (error) {
    console.error("Could not read visitor counts:", error instanceof Error ? error.message : "unknown error");
    return null;
  }
}

// /owner: the secret link lands here. Without the owner cookie this shows a plain "not available"
// page (and checks the token, if the address has one). With it, this is the admin courses list.
export default async function OwnerHome() {
  if (!(await isOwner())) return <OwnerSignIn />;

  const [catalog, visitors] = await Promise.all([getCatalog(), visitorCountsOrNull()]);
  const courses = catalog.courses.map((course) => ({
    id: course.id,
    slug: course.slug,
    code: course.code,
    name: course.name,
    items: materialsOf(catalog, course.id).length + examsOf(catalog, course.id).length,
  }));

  return <OwnerCourses courses={courses} visitors={visitors} />;
}
