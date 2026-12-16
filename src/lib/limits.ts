// Shared by the server (which enforces it) and the owner's browser (which checks first
// so a wrong file is turned away before anything is uploaded).
export const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB, the limit shown in Figma

// Sections (tabs) on one course: how many, and how long a custom name can be.
export const MAX_SECTIONS_PER_COURSE = 12;
export const MAX_SECTION_NAME = 40;

// Mock exams. The JSON file is checked in the owner's browser first and again on the server.
// 512 KB is far more than any test bank needs, and stays safely under the 1 MB a server action accepts.
export const MAX_EXAM_FILE_BYTES = 512 * 1024;
export const MAX_QUESTIONS_PER_EXAM = 300;
export const MAX_EXAM_TITLE = 120;
export const MAX_EXAMS_PER_COURSE = 50;
export const MAX_TIME_LIMIT_MINUTES = 600;
// What the "Add mock exam" form starts with.
export const DEFAULT_TIME_LIMIT_MINUTES = 60;
export const DEFAULT_PASS_MARK = 70;
