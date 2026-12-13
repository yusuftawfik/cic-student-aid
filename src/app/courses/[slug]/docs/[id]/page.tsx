import type { Metadata } from "next";
import { notFound } from "next/navigation";
import en from "@messages/en.json";
import { PdfViewerLoader } from "@/components/PdfViewerLoader";
import { findMaterial, getCatalog } from "@/lib/data";
import { pdfUrl } from "@/lib/pdf";

type Props = { params: Promise<{ slug: string; id: string }> };

// Files that exist at build time are pre-built. A file the owner adds later is built the first
// time someone opens it (dynamicParams stays on), so no redeploy is needed.
export async function generateStaticParams() {
  const { courses, materials } = await getCatalog();
  return materials.flatMap((material) => {
    const course = courses.find((c) => c.id === material.courseId);
    return course ? [{ slug: course.slug, id: material.id }] : [];
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const found = findMaterial(await getCatalog(), slug, id);
  return { title: found ? `${found.material.title} · ${en.app.name}` : en.app.name };
}

export default async function DocumentPage({ params }: Props) {
  const { slug, id } = await params;
  const found = findMaterial(await getCatalog(), slug, id);
  if (!found) notFound();

  const { course, material } = found;
  return (
    <PdfViewerLoader
      title={material.title}
      url={pdfUrl(material.r2Key)}
      downloadUrl={pdfUrl(material.r2Key, material.title)}
      pageCount={material.pageCount}
      backHref={`/courses/${course.slug}`}
    />
  );
}
