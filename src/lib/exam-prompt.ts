// The prompt the owner copies and pastes into an AI, together with the teacher's test bank.
// Kept as code (not in the translation files) because the AI must always get it in English,
// exactly as written, whatever language the site is shown in.
export const EXAM_AI_PROMPT = `Convert the attached test bank into JSON matching the template.
- Copy questions and options exactly. Do not reword, add or skip any.
- If the file marks the answer, set "answer_source" to "test_bank".
- If not, set "correct" to null and "answer_source" to "missing". Do not guess.
- Include an explanation only if the file has one. Otherwise set it to null.
- Return only the JSON.`;

// The file name of the downloadable template (it lives in /public).
export const EXAM_TEMPLATE_PATH = "/exam-template.json";
