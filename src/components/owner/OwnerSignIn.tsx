"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import en from "@messages/en.json";
import { EmptyState } from "@/components/EmptyState";
import { CircleAlert } from "@/components/icons";

// Shown at /owner to anyone who doesn't have the owner cookie. The secret link looks like
// /owner#<token>. The part after # never leaves the browser by itself, so this page reads it,
// sends it once to the server to check, and then removes it from the address bar.
// Anyone else just sees the same "not available" page as any unknown address.
type Outcome = "ok" | "denied" | "limited" | "error";

// The address bar percent-encodes odd characters (a stray space becomes %20), and a copied
// token often carries an invisible space or newline. Undo that so a correct token still works.
function cleanToken(raw: string) {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

export function OwnerSignIn() {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    if (!token) return;
    let stale = false;

    fetch("/api/owner/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: cleanToken(token) }),
    })
      .then((response) => {
        if (stale) return;
        // Whatever the answer, the token must not stay in the address bar or the history.
        window.history.replaceState(null, "", window.location.pathname);
        if (response.ok) {
          setOutcome("ok");
          router.refresh(); // the page is rebuilt on the server, now with the owner cookie
        } else {
          setOutcome(response.status === 429 ? "limited" : response.status === 401 ? "denied" : "error");
        }
      })
      .catch(() => {
        if (stale) return;
        window.history.replaceState(null, "", window.location.pathname);
        setOutcome("error");
      });

    return () => {
      stale = true;
    };
  }, [token, router]);

  const status = outcome ?? (token ? "ok" : "denied");
  const s = en.owner.signIn;

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      {status === "ok" ? (
        <p role="status" className="text-body text-fg-secondary">
          {s.checking}
        </p>
      ) : status === "limited" ? (
        <EmptyState icon={<CircleAlert className="text-icon-accent" />} title={s.limitedTitle} message={s.limitedMessage} />
      ) : status === "error" ? (
        <EmptyState icon={<CircleAlert className="text-icon-accent" />} title={s.errorTitle} message={s.errorMessage} />
      ) : (
        <EmptyState
          icon={<CircleAlert className="text-icon-accent" />}
          title={en.notFound.title}
          message={en.notFound.message}
        />
      )}
    </main>
  );
}
