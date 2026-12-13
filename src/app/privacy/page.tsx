import type { Metadata } from "next";
import en from "@messages/en.json";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: `${en.legal.privacy.title} · ${en.app.name}`,
};

export default function PrivacyPage() {
  return <LegalPage content={en.legal.privacy} />;
}
