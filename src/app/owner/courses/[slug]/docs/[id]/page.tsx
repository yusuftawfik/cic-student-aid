import { notFound } from "next/navigation";
import en from "@messages/en.json";
import { PdfViewerLoader } from "@/components/PdfViewerLoader";
import { findMaterial, getCatalog } from "@/lib/data";
import { isOwner } from "@/lib/owner-session";
import { pdfUrl } from "@/lib/pdf";

type Props = { params: Promise<{ slug: string; id: string }> };

// The student viewer with a trash button added to its floating bar (Figma A3).
export default async function OwnerDocumentPage({ params }: Props) {
  if (!(await isOwner())) notFound();

  const { slug, id } = await params;
  const found = findMaterial(await getCatalog(), slug, id);
  if (!found) notFound();

  const { course, material } = found;
  const backHref = `/owner/courses/${course.slug}`;

  return (
    <PdfViewerLoader
      title={material.title}
      url={pdfUrl(material.r2Key)}
      pageCount={material.pageCount}
      backHref={backHref}
      ownerDelete={{ materialId: material.id, sectionLabel: en.tabs[material.category], redirectTo: backHref }}
    />
  );
}
