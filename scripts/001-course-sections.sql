-- Per-course sections (the tabs on a course page).
-- Safe to run once, BEFORE deploying the matching code. It only adds things, and the old code
-- keeps working after it (it ignores the new table and column).

-- 1. One row per tab a course has. The four standard tabs are kinds of their own; "custom"
--    tabs carry a name chosen by the owner.
create table public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  kind text not null check (kind in ('material', 'exercise', 'notes', 'exams', 'custom')),
  name text check (name is null or char_length(name) between 1 and 40),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- Only custom sections have a name; the standard ones are named (and translated) by the site.
  constraint course_sections_name_matches_kind check ((kind = 'custom') = (name is not null))
);

-- A course can have each standard section once, but any number of custom ones.
create unique index course_sections_one_per_kind
  on public.course_sections (course_id, kind) where kind <> 'custom';
create index course_sections_course_position on public.course_sections (course_id, position);

-- Same rule as every other table: Row Level Security on, no public policies.
alter table public.course_sections enable row level security;

-- 2. Files belong to a section. The old "category" stays (and stays filled for the standard
--    sections) but is no longer required, because custom sections have no category.
alter table public.materials
  add column section_id uuid references public.course_sections(id) on delete cascade;
create index materials_section_id on public.materials (section_id);
alter table public.materials alter column category drop not null;

-- 3. Give every existing course the four standard sections, then point its files at them.
insert into public.course_sections (course_id, kind, position)
select c.id, k.kind, k.position
from public.courses c
cross join (values ('material', 0), ('exercise', 1), ('notes', 2), ('exams', 3)) as k(kind, position);

update public.materials m
set section_id = s.id
from public.course_sections s
where s.course_id = m.course_id and s.kind = m.category and m.section_id is null;
