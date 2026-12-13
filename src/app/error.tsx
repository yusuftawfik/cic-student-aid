"use client";

import en from "@messages/en.json";
import { EmptyState } from "@/components/EmptyState";
import { CircleAlert } from "@/components/icons";

// Safety net: if something unexpected breaks while a page is showing, the student gets
// a calm screen with a retry button instead of a blank page. Not in Figma, so it reuses
// the same EmptyState and button style as the PDF error screen.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState
        icon={<CircleAlert className="text-icon-accent" />}
        title={en.errors.title}
        message={en.errors.message}
        action={
          <button
            type="button"
            onClick={reset}
            className="flex h-12 items-center justify-center rounded-button border border-line bg-surface px-6 text-label"
          >
            {en.errors.retry}
          </button>
        }
      />
    </main>
  );
}
