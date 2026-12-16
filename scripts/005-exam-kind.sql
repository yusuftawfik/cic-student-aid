-- Exercise quizzes (Phase 4c).
-- Safe to run once, and it MUST be run BEFORE deploying the matching code, because the site's
-- course list reads this column. It only adds a column; every exam you already have stays a mock exam.

-- The Exercises tab holds quizzes built the same way as mock exams, so they live in the same table.
-- "exam" is a mock exam, "exercise" is a quiz for the Exercises tab.
alter table public.exams
  add column kind text not null default 'exam' check (kind in ('exam', 'exercise'));
