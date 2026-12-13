import Link from "next/link";
import en from "@messages/en.json";

export function FooterLinks() {
  return (
    <footer className="flex items-center justify-center gap-2 px-6 pt-4 pb-6 text-small text-fg-secondary">
      <Link href="/privacy" className="underline">
        {en.footer.privacy}
      </Link>
      <span aria-hidden="true">·</span>
      <Link href="/terms" className="underline">
        {en.footer.terms}
      </Link>
      <span aria-hidden="true">·</span>
      <a href="mailto:tawfiky107@gmail.com" className="underline">
        {en.footer.contact}
      </a>
    </footer>
  );
}
