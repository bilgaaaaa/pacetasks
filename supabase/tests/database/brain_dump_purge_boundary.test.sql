-- pgTAP boundary tests for public.purge_brain_dump_raw_text: raw text is kept
-- until it is older than 30 days. Run with `npm run db:test` (needs `npx supabase start`).
begin;
select plan(5);

insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111');

insert into public.brain_dump_sessions (
  id, user_id, channel, raw_text, time_zone, proposal, ai_provider, ai_model, prompt_version, created_at
) values
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'app',
    'keep me',
    'Europe/Rome',
    '{"candidates": []}',
    'rules',
    'rules',
    'v1',
    now() - interval '30 days' + interval '1 minute'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'app',
    'wipe me',
    'Europe/Rome',
    '{"candidates": []}',
    'rules',
    'rules',
    'v1',
    now() - interval '30 days' - interval '1 minute'
  );

select is(public.purge_brain_dump_raw_text(), 1, 'purges only the row older than 30 days');

select is(
  (select raw_text from public.brain_dump_sessions where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'keep me',
  'keeps raw text created 30 days minus 1 minute ago'
);
select is(
  (select raw_text from public.brain_dump_sessions where id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  null,
  'wipes raw text created 30 days plus 1 minute ago'
);
select is(
  (select proposal from public.brain_dump_sessions where id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  '{"candidates": []}'::jsonb,
  'leaves the proposal after wiping raw text'
);
select is(public.purge_brain_dump_raw_text(), 0, 'a second purge finds nothing left to wipe');

select * from finish();
rollback;
