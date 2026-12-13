import type { Metadata } from "next";
import en from "@messages/en.json";

// Everything under /owner depends on who is asking (the owner cookie), so none of it is pre-built.
// Search engines are told to stay away, and the address is never passed on as a referrer.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${en.owner.admin} · ${en.app.name}`,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
