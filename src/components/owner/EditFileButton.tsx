"use client";

import { useState } from "react";
import en from "@messages/en.json";
import { Edit } from "@/components/icons";
import { EditFileSheet } from "@/components/owner/EditFileSheet";

// The pencil button in the owner's PDF viewer (it sits in the floating bar, beside the trash button).
export function EditFileButton({
  file,
}: {
  file: { id: string; courseId: string; sectionId: string; title: string };
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={en.owner.editFile.aria.replace("{title}", file.title)}
        className="pressable flex size-11 items-center justify-center rounded-button text-icon-secondary hover:bg-muted hover:text-icon min-[400px]:size-12"
      >
        <Edit />
      </button>
      {open && <EditFileSheet file={file} onClose={() => setOpen(false)} />}
    </>
  );
}
