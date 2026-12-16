"use client";

import { useEffect, useRef, type ReactNode } from "react";

// The owner's pop-ups use the browser's built-in <dialog>: it already traps the keyboard focus,
// closes on Escape, and dims the page behind it. A "sheet" slides up from the bottom (Figma add
// sheets); a "dialog" sits in the middle (Figma delete confirmations); "full" covers the whole
// screen (the mock exam preview, which is a long list).
// The caller mounts this only while it is open, so every opening starts with a clean form.
type ModalProps = {
  variant: "sheet" | "dialog" | "full";
  labelledBy: string;
  onClose: () => void;
  // While true (an upload or delete is running) Escape and a tap outside do nothing.
  busy?: boolean;
  children: ReactNode;
};

export function Modal({ variant, labelledBy, onClose, busy = false, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const shape =
    variant === "sheet"
      ? "max-h-[90dvh] mx-auto mt-auto mb-0 w-full max-w-md rounded-t-xl rounded-b-none"
      : variant === "full"
        ? "m-0 h-dvh max-h-none w-full max-w-none rounded-none border-0"
        : "max-h-[90dvh] m-auto w-[calc(100%-3rem)] max-w-sm rounded-xl";

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      // The dialog has no padding of its own, so a click on the dialog itself is a click on the dimmed area.
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy && variant !== "full") onClose();
      }}
      className={`animate-enter overflow-y-auto border border-line bg-surface p-0 text-fg shadow-floating backdrop:bg-overlay/50 ${shape}`}
    >
      {children}
    </dialog>
  );
}

// The small grey handle at the top of a sheet.
export function SheetHandle() {
  return <div aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-line-strong/40" />;
}
