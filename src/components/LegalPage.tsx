import en from "@messages/en.json";
import { ViewerHeader } from "@/components/ViewerHeader";

export type LegalContent = {
  title: string;
  heading: string;
  intro: string | null;
  sections: { title: string; body: string }[];
};

// Turns any email address inside a paragraph into a mailto link, like the footer's Contact link.
function withMailLinks(text: string) {
  return text.split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={`mailto:${part}`} className="underline">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

// Shared layout for the privacy and terms pages (Figma Legal_Privacy / Legal_Terms).
// It reuses the viewer's header, so the back button and spacing match the other screens.
export function LegalPage({ content }: { content: LegalContent }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col sm:max-w-2xl lg:max-w-none">
      <ViewerHeader title={content.title} backHref="/" backLabel={en.course.back} />
      <main className="mx-auto w-full max-w-md px-6 pt-2 pb-6 sm:max-w-2xl lg:max-w-[720px] lg:px-0 lg:pb-12">
        <article className="animate-enter flex flex-col gap-6 overflow-clip break-words rounded-sm border border-line bg-surface p-5 min-[400px]:p-8">
          <div className="flex flex-col gap-2">
            <p className="text-overline uppercase">{en.legal.overline}</p>
            <h2 className="font-serif text-doc-title">{content.heading}</h2>
          </div>
          <hr className="h-px w-full border-0 bg-line" />
          {content.intro && <p className="font-serif text-doc-body">{content.intro}</p>}
          {content.sections.map((section) => (
            <section key={section.title} className="flex flex-col gap-2">
              <h3 className="font-serif text-doc-heading">{section.title}</h3>
              <p className="font-serif text-doc-body">{withMailLinks(section.body)}</p>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
