// Shared by the server (which enforces it) and the owner's browser (which checks first
// so a wrong file is turned away before anything is uploaded).
export const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB, the limit shown in Figma

// Sections (tabs) on one course: how many, and how long a custom name can be.
export const MAX_SECTIONS_PER_COURSE = 12;
export const MAX_SECTION_NAME = 40;
