import en from "@messages/en.json";
import type { ActionError } from "@/lib/action-result";

// Class names shared by the owner's sheets and dialogs, so every button and field looks the same.
export const primaryButton =
  "pressable flex h-12 flex-1 items-center justify-center rounded-button bg-accent px-4 text-label text-fg-on-accent disabled:bg-muted disabled:text-fg-disabled";

export const secondaryButton =
  "pressable flex h-12 flex-1 items-center justify-center rounded-button border border-line bg-surface px-4 text-label disabled:text-fg-disabled";

export const inputClass =
  "h-12 w-full rounded-button border border-line-strong/60 bg-surface px-4 text-body placeholder:text-fg-disabled focus-visible:border-line-accent focus-visible:outline-none";

// An error code from an owner action, in words.
export const errorText = (error: ActionError) => en.owner.errors[error];
