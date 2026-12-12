import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-sans-arabic";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import en from "@messages/en.json";
import "./globals.css";

export const metadata: Metadata = {
  title: en.app.name,
  description: en.app.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
