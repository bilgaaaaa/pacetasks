-- pgTAP tests for the Plan my week data: planned day and part, place need,
-- Someday's "bring back on" date and the day_setups table. Run with `npm run db:test`
-- (needs `npx supabase start`).
begin;
select plan(10);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222');

-- New task columns
select has_column('public', 'tasks', 'planned_date', 'tasks has a planned day');
select has_column('public', 'tasks', 'planned_part', 'tasks has a planned part of the day');
select has_column('public', 'tasks', 'place_need', 'tasks has where the task can be done');
select has_column('public', 'tasks', 'someday_until', 'tasks has a date to bring a parked task back');

select throws_ok(
  $$ insert into public.tasks (user_id, title, planned_part)
     values ('11111111-1111-1111-1111-111111111111', 'no day', 'evening') $$,
  '23514', null, 'a planned part needs a planned day'
);
select throws_ok(
  $$ insert into public.tasks (user_id, title, place_need)
     values ('11111111-1111-1111-1111-111111111111', 'odd place', 'office') $$,
  '23514', null, 'place_need is home or anywhere'
);

insert into public.user_settings (user_id) values
  ('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ update public.user_settings set week_plan_day = -1
     where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'week_plan_day -1 is rejected'
);
select throws_ok(
  $$ update public.user_settings set week_plan_day = 7
     where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'week_plan_day 7 is rejected'
);

-- day_setups: each user sees and writes only their own days.
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.day_setups (date, place_id) values ('2026-12-02', 'luigi');

set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
insert into public.day_setups (date) values ('2026-12-02');

set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select is((select count(*) from public.day_setups), 1::bigint, 'a user sees only their own day setups');
select throws_ok(
  $$ insert into public.day_setups (user_id, date)
     values ('22222222-2222-2222-2222-222222222222', '2026-12-03') $$,
  '42501', null, 'a user cannot write a day setup for someone else'
);

select * from finish();
rollback;
