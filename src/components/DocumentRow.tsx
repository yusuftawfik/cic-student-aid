import Link from "next/link";
import en from "@messages/en.json";
import { ChevronRight, Download, FilePdf } from "@/components/icons";
import { pdfUrl } from "@/lib/pdf";
import type { Material } from "@/lib/types";

// The row opens the viewer. The download button sits on top of it, as its own link, because
// a link can't be placed inside another link. The row's link is stretched over the whole card.
export function DocumentRow({ material, courseSlug }: { material: Material; courseSlug: string }) {
  return (
    <div className="pressable relative flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-line-strong/40">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-accent-subtle">
        <FilePdf className="text-icon-accent" />
      </span>
      <Link
        href={`/courses/${courseSlug}/docs/${material.id}`}
        className="flex min-w-0 flex-1 flex-col gap-1 after:absolute after:inset-0 after:rounded-lg"
      >
        <span className="break-words text-headline">{material.title}</span>
        <span className="text-small text-fg-secondary">
          {en.course.documentMeta.replace("{count}", String(material.pageCount))}
        </span>
      </Link>
      <a
        href={pdfUrl(material.r2Key, material.title)}
        download={`${material.title}.pdf`}
        aria-label={en.course.download.replace("{title}", material.title)}
        className="pressable relative z-10 flex size-11 shrink-0 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon"
      >
        <Download />
      </a>
      <ChevronRight className="text-icon-secondary" />
    </div>
  );
}
