import { notFound } from "next/navigation";
import { PdfViewerLoader } from "@/components/PdfViewerLoader";
import { findMaterial, getCatalog } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";
import { pdfUrl } from "@/lib/pdf";
import { sectionTitle } from "@/lib/sections";

type Props = { params: Promise<{ slug: string; id: string }> };

// The student viewer with a trash button added to its floating bar (Figma A3).
export default async function OwnerDocumentPage({ params }: Props) {
  if (!(await isOwner())) notFound();

  const { slug, id } = await params;
  const found = findMaterial(await getCatalog(), slug, id);
  if (!found) notFound();

  const { course, material, section } = found;
  const backHref = `/owner/courses/${course.slug}`;

  return (
    <PdfViewerLoader
      title={material.title}
      url={pdfUrl(material.r2Key)}
      downloadUrl={pdfUrl(material.r2Key, material.title)}
      pageCount={material.pageCount}
      backHref={backHref}
      ownerDelete={{
        materialId: material.id,
        courseId: material.courseId,
        sectionId: material.sectionId,
        sectionLabel: sectionTitle(section),
        redirectTo: backHref,
      }}
    />
  );
}
