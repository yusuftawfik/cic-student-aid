-- Anonymous weekly counting (Phase 3).
-- Safe to run once, BEFORE deploying the matching code. It only adds rules and one function;
-- the weekly_devices table itself already exists from Phase 2.

-- 1. Reject junk. A device ID is always a random UUID made by the student's browser, and a week
--    always starts on a Saturday (Postgres day-of-week 6), so anything else is not ours.
alter table public.weekly_devices
  add constraint weekly_devices_device_id_format
    check (device_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  add constraint weekly_devices_week_start_is_saturday
    check (extract(dow from week_start) = 6);

-- 2. "This week's count" looks rows up by week, which the primary key (device first) can't do fast.
create index weekly_devices_week_start on public.weekly_devices (week_start);

-- 3. The all-time number (the one for the CV): how many different devices ever showed up.
--    Only the server's secret key may call it. Row Level Security still has no public policies.
create or replace function public.count_distinct_devices()
returns bigint
language sql
stable
set search_path = ''
as $$
  select count(distinct device_id) from public.weekly_devices
$$;

revoke all on function public.count_distinct_devices() from public, anon, authenticated;
grant execute on function public.count_distinct_devices() to service_role;
