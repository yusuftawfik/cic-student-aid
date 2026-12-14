"use client";

import { useState } from "react";
import en from "@messages/en.json";
import { Trash } from "@/components/icons";
import { DeleteFileDialog } from "@/components/owner/DeleteFileDialog";

// The trash button in the owner's PDF viewer (it sits in the floating bar, beside Previous and Next).
export function DeleteFileButton({
  materialId,
  title,
  sectionLabel,
  redirectTo,
}: {
  materialId: string;
  title: string;
  sectionLabel: string;
  redirectTo: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={en.owner.deleteFileAria.replace("{title}", title)}
        className="pressable flex size-11 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon min-[400px]:size-12"
      >
        <Trash />
      </button>
      {open && (
        <DeleteFileDialog
          file={{ id: materialId, title }}
          sectionLabel={sectionLabel}
          redirectTo={redirectTo}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
