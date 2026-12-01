-- Plan my week, part 2: a task can be created already planned. Adding from Today
-- plans the task for today (and the Mac's DeskFocus does the same), so it never
-- lands in To do by surprise. create_task is replaced unchanged from
-- 20261116000000_task_repeats.sql except that the draft may carry planned_date,
-- planned_part and place_need; the table's checks (tasks_planned_part_needs_date,
-- the part and place values) still reject bad values.

create or replace function public.create_task(draft jsonb)
returns public.tasks
language plpgsql
security invoker
set search_path = ''
as $$
declare
  allowed_keys constant text[] := array[
    'title', 'estimated_minutes', 'timing', 'category', 'scheduled_time',
    'window_start', 'window_end',
    'reminder_minutes_before', 'due_date', 'due_kind', 'notes', 'priority',
    'energy_level', 'flexible', 'tags', 'source', 'source_language', 'ai_confidence',
    'repeat_rule', 'repeat_anchor', 'planned_date', 'planned_part', 'place_need'
  ];
  v_user_id uuid := auth.uid();
  v_unknown_keys text[];
  v_title text;
  v_tags text[];
  v_repeat_rule text := nullif(btrim(draft ->> 'repeat_rule'), '');
  v_task public.tasks;
begin
  if v_user_id is null then
    raise exception 'create_task: not authenticated' using errcode = '28000';
  end if;

  if draft is null or jsonb_typeof(draft) <> 'object' then
    raise exception 'create_task: draft must be a JSON object' using errcode = '22023';
  end if;

  -- Unknown keys are rejected so a typo or a smuggled user_id fails loudly.
  select array_agg(k) into v_unknown_keys
  from jsonb_object_keys(draft) as k
  where k <> all (allowed_keys);
  if v_unknown_keys is not null then
    raise exception 'create_task: unknown fields %', v_unknown_keys using errcode = '22023';
  end if;

  v_title := btrim(coalesce(draft ->> 'title', ''));
  if v_title = '' then
    raise exception 'create_task: title is required' using errcode = '22023';
  end if;

  if draft ? 'tags' and jsonb_typeof(draft -> 'tags') not in ('array', 'null') then
    raise exception 'create_task: tags must be an array' using errcode = '22023';
  end if;

  -- Trim tags and drop empty/duplicate ones, keeping the caller's order.
  select coalesce(array_agg(tag order by first_pos), '{}') into v_tags
  from (
    select btrim(t.value) as tag, min(t.pos) as first_pos
    from jsonb_array_elements_text(
      case when jsonb_typeof(draft -> 'tags') = 'array' then draft -> 'tags' else '[]'::jsonb end
    ) with ordinality as t(value, pos)
    where btrim(t.value) <> ''
    group by btrim(t.value)
  ) as cleaned;

  insert into public.tasks (
    user_id, title, estimated_minutes, timing, category, scheduled_time,
    window_start, window_end,
    reminder_minutes_before, due_date, due_kind, notes, priority, energy_level,
    flexible, tags, source, source_language, ai_confidence,
    repeat_rule, repeat_anchor, planned_date, planned_part, place_need
  )
  values (
    v_user_id,
    v_title,
    coalesce((draft ->> 'estimated_minutes')::int, 5),
    coalesce(draft ->> 'timing', 'anytime'),
    nullif(btrim(draft ->> 'category'), ''),
    nullif(btrim(draft ->> 'scheduled_time'), ''),
    nullif(btrim(draft ->> 'window_start'), ''),
    nullif(btrim(draft ->> 'window_end'), ''),
    (draft ->> 'reminder_minutes_before')::smallint,
    (draft ->> 'due_date')::date,
    draft ->> 'due_kind',
    nullif(btrim(draft ->> 'notes'), ''),
    draft ->> 'priority',
    draft ->> 'energy_level',
    coalesce((draft ->> 'flexible')::boolean, false),
    v_tags,
    coalesce(draft ->> 'source', 'app'),
    draft ->> 'source_language',
    (draft ->> 'ai_confidence')::real,
    v_repeat_rule,
    case when v_repeat_rule is not null
      then coalesce((draft ->> 'repeat_anchor')::date, (draft ->> 'due_date')::date, current_date)
    end,
    (draft ->> 'planned_date')::date,
    draft ->> 'planned_part',
    coalesce(draft ->> 'place_need', 'anywhere')
  )
  returning * into v_task;

  return v_task;
end;
$$;

revoke all on function public.create_task(jsonb) from public, anon;
grant execute on function public.create_task(jsonb) to authenticated;
