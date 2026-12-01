-- Plan my week, part 1: where a task is planned (day and part of the day), whether
-- it needs the user at home, when a parked task comes back, the user's places,
-- duties and usual week, and what each day looks like (day_setups). Values mirror
-- supabase/functions/_shared/domain/task.ts, dayParts.ts, places.ts and daySetup.ts.

-- 1. Planned day and part. Separate from due_date / due_kind, which stay the
-- user's own constraints; a part only makes sense on a day.
alter table public.tasks
  add column if not exists planned_date date,
  add column if not exists planned_part text,
  add column if not exists place_need text not null default 'anywhere',
  add column if not exists someday_until date;

alter table public.tasks
  add constraint tasks_planned_part_values check (planned_part in ('morning', 'afternoon', 'evening')),
  add constraint tasks_planned_part_needs_date check (planned_part is null or planned_date is not null),
  add constraint tasks_place_need_values check (place_need in ('home', 'anywhere'));

comment on column public.tasks.planned_date is 'Local day the plan put the task on, "YYYY-MM-DD"; null = in To do.';
comment on column public.tasks.planned_part is 'Part of the planned day: morning, afternoon or evening; null = any time that day.';
comment on column public.tasks.place_need is 'Where the task can be done: home (needs the user at home) or anywhere.';
comment on column public.tasks.someday_until is 'Local day a parked ("someday") task comes back; null = stays parked.';

-- 2. Places, duties and the usual week live with the other settings as JSON that
-- the domain parsers validate (places.ts, usualWeek.ts). A null usual week is
-- derived from work_start_hour / work_end_hour.
alter table public.user_settings
  add column if not exists places jsonb not null default '[]',
  add column if not exists duties jsonb not null default '[]',
  add column if not exists usual_week jsonb,
  add column if not exists week_plan_day smallint not null default 0;

alter table public.user_settings
  add constraint user_settings_week_plan_day_range check (week_plan_day between 0 and 6);

comment on column public.user_settings.places is 'The user''s away places, [{ id, name }]; Home is implicit.';
comment on column public.user_settings.duties is 'Things that take time out of a day, [{ id, name, minutes }].';
comment on column public.user_settings.usual_week is 'Seven days, Sunday first: [{ workDay, startHour, endHour }]; null = from work hours.';
comment on column public.user_settings.week_plan_day is 'Weekday the "Plan your week" prompt comes on: 0 = Sunday … 6 = Saturday.';

-- 3. One row per user and date: where the user is that evening and the next
-- morning (null = Home) and which duties apply. The primary key also serves
-- lookups by (user_id, date).
create table if not exists public.day_setups (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  place_id text,
  duty_ids text[] not null default '{}',
  source text not null default 'user' check (source in ('suggested', 'user')),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

comment on table public.day_setups is 'What each planned day looks like for a user: place and duties.';

-- 4. Each user reads and writes only their own days, like tasks.
alter table public.day_setups enable row level security;

drop policy if exists "day_setups_select_own" on public.day_setups;
create policy "day_setups_select_own" on public.day_setups
  for select using (auth.uid() = user_id);

drop policy if exists "day_setups_insert_own" on public.day_setups;
create policy "day_setups_insert_own" on public.day_setups
  for insert with check (auth.uid() = user_id);

drop policy if exists "day_setups_update_own" on public.day_setups;
create policy "day_setups_update_own" on public.day_setups
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "day_setups_delete_own" on public.day_setups;
create policy "day_setups_delete_own" on public.day_setups
  for delete using (auth.uid() = user_id);
