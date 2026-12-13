import en from "@messages/en.json";
import { EmptyState } from "@/components/EmptyState";
import { CircleAlert } from "@/components/icons";

// Shown for any address the site doesn't have (Figma "Page not available").
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={<CircleAlert className="text-icon-accent" />}
        title={en.notFound.title}
        message={en.notFound.message}
      />
    </main>
  );
}
