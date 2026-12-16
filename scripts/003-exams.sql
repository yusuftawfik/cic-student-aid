-- Mock exams (Phase 4a).
-- Safe to run once, BEFORE deploying the matching code. It only adds rules and an index;
-- the exams table itself already exists from Phase 2 (and is empty).

-- 1. Questions are always a list. Reject anything else (an object, a string, null).
alter table public.exams
  add constraint exams_questions_is_array check (jsonb_typeof(questions) = 'array');

-- 2. Titles are short, and never empty.
alter table public.exams
  add constraint exams_title_length check (char_length(title) between 1 and 120);

-- 3. A course's exam list is always read as "this course's published exams".
create index exams_course_published on public.exams (course_id, published);

-- Row Level Security is already on for this table, with no public policies. Nothing to change.
