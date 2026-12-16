-- Mock exams: a ready-made question count (Phase 4b).
-- Safe to run once, and it MUST be run BEFORE deploying the matching code, because the site's
-- course list reads this column. It only adds a column; nothing existing changes.

-- The course lists show "40 questions", and reading every exam's full list of questions just
-- to count them would make each page build slow. The database keeps the count up to date itself.
alter table public.exams
  add column question_count integer generated always as (jsonb_array_length(questions)) stored;
