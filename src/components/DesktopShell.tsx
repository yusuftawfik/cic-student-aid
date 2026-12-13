"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import en from "@messages/en.json";
import { Menu } from "@/components/icons";

// Whether the drawer is open is remembered while the student moves between pages, so
// picking a course doesn't pop a drawer they had closed back open. It starts open on load.
let drawerOpen = true;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function toggleDrawer() {
  drawerOpen = !drawerOpen;
  listeners.forEach((listener) => listener());
}

function useDrawerOpen() {
  return useSyncExternalStore(subscribe, () => drawerOpen, () => true);
}

// Desktop only (1024px and up): the courses drawer sits beside the page and the menu
// button shows or hides it. On phones the drawer is never shown, so nothing changes there.
// The drawer's content is built on the server and passed in, so the page stays static.
export function DesktopShell({ drawer, children }: { drawer: ReactNode; children: ReactNode }) {
  const open = useDrawerOpen();

  return (
    <div className="lg:flex lg:min-h-dvh">
      {/* The outer box changes width (a short slide); the inner one keeps its size, so the text never reflows. */}
      <aside
        id="courses-drawer"
        inert={!open}
        className={`sticky top-0 z-10 hidden h-dvh shrink-0 self-start overflow-hidden bg-surface transition-[width,box-shadow] duration-200 ease-out lg:block ${
          open ? "w-80 border-e border-line-strong/40 shadow-drawer" : "w-0"
        }`}
      >
        <div className="flex h-full w-80 flex-col gap-6 overflow-y-auto px-4 pt-12 pb-6">{drawer}</div>
      </aside>
      <div className="min-w-0 lg:flex-1">{children}</div>
    </div>
  );
}

// Hamburger from Figma: highlighted while the drawer is open.
export function MenuButton() {
  const open = useDrawerOpen();

  return (
    <button
      type="button"
      onClick={toggleDrawer}
      aria-label={en.courses.toggleDrawer}
      aria-expanded={open}
      aria-controls="courses-drawer"
      className={`pressable hidden size-12 shrink-0 items-center justify-center rounded-button border lg:flex ${
        open ? "border-line-accent bg-accent-subtle" : "border-line bg-surface"
      }`}
    >
      <Menu className={open ? "text-icon-accent" : "text-icon"} />
    </button>
  );
}
