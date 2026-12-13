import Link from "next/link";
import en from "@messages/en.json";
import { ChevronLeft } from "@/components/icons";

export function BackButton({
  href = "/",
  label = en.course.back,
  className = "",
}: {
  href?: string;
  label?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`pressable flex size-12 shrink-0 items-center justify-center rounded-button border border-line bg-surface hover:border-line-strong/40 ${className}`}
    >
      <ChevronLeft className="text-icon" />
    </Link>
  );
}
