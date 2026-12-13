import { OwnerCourses } from "@/components/owner/OwnerCourses";
import { OwnerSignIn } from "@/components/owner/OwnerSignIn";
import { getCatalog, materialsOf } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";

// /owner: the secret link lands here. Without the owner cookie this shows a plain "not available"
// page (and checks the token, if the address has one). With it, this is the admin courses list.
export default async function OwnerHome() {
  if (!(await isOwner())) return <OwnerSignIn />;

  const catalog = await getCatalog();
  const courses = catalog.courses.map((course) => ({
    id: course.id,
    slug: course.slug,
    code: course.code,
    name: course.name,
    items: materialsOf(catalog, course.id).length,
  }));

  return <OwnerCourses courses={courses} />;
}
