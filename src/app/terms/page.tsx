import type { Metadata } from "next";
import en from "@messages/en.json";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: `${en.legal.terms.title} · ${en.app.name}`,
};

export default function TermsPage() {
  return <LegalPage content={en.legal.terms} />;
}
