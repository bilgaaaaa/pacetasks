# Plan my week, part 1: data and planning rules — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the data model and the pure planning rules for Plan my week, with no visible change to the app.

**Architecture:** One migration adds the new task columns, the settings fields and the `day_setups` table. New pure modules in `@domain/` (`dayParts`, `usualWeek`, `places`, `daySetup`, `weekPlan`) hold every rule, tested with Jest; the app does not call them yet. The demo backend and the privacy pages follow the new data.

**Tech Stack:** TypeScript, Supabase Postgres (pgTAP), Jest (`jest-expo`, pinned to Europe/Rome), Deno for the shared domain.

**Spec:** `design/specs/2026-12-01-plan-my-week-design.md` (sections 5.2, 5.3, 5.8, 5.9 and phase 1 of section 6)

## Global Constraints

- Follow `.cursor/rules/pacetasks.mdc`: pure rules in `supabase/functions/_shared/domain/`, relative imports there use explicit `.ts` extensions and `import type` for types (or Deno breaks).
- Every exported function or type gets a 1–2 sentence comment saying why, not what.
- snake_case only for database columns, mirrored exactly in `@domain/task`; camelCase everywhere else.
- Never edit an applied migration; the new file is `supabase/migrations/20261201000000_plan_my_week.sql`.
- A new table with user data references `auth.users (id) on delete cascade` and gets a line in `supabase/tests/database/delete_account.test.sql`.
- Any change to what is stored about a user updates `docs/privacy.html` and `docs/it/privacy.html` in the same change.
- Part-of-day hours: morning 6–12, afternoon 12–18, evening 18–23. Fill ratio 0.6. Home place id `"home"`.
- Weekday indexes follow `weekdayIndex` in `@domain/dates`: 0 = Sunday … 6 = Saturday.
- No change to what the app shows in this part. `npm run verify` must pass unchanged.

## Review Focus

1. A task longer than any part's capacity (e.g. 240 minutes on a workday) must end up in `unplaced`, never squeezed into an overfull part.
2. A "home" task in a week where every evening is away must still find a weekend morning or afternoon at home if one exists, and otherwise be `unplaced`.
3. Today's parts that are already over (`nowHour` past their end) must get nothing.
4. A deadline (`due_kind "by"`) earlier than every planned date must still be placed on the first date (late beats lost) with reason `deadline`.
5. Malformed JSON in `user_settings.places`, `duties` or `usual_week` (wrong types, too long names, duplicates) must parse to a safe value, never throw.

---

### Task 1: Migration and database tests

**Files:**
- Create: `supabase/migrations/20261201000000_plan_my_week.sql`
- Create: `supabase/tests/database/plan_my_week.test.sql`
- Modify: `supabase/tests/database/delete_account.test.sql` (seed a `day_setups` row for user 1, assert it is gone; bump `plan(n)`)

**Interfaces:**
- Produces columns: `tasks.planned_date date null`, `tasks.planned_part text null` (check in `'morning','afternoon','evening'`; constraint `tasks_planned_part_needs_date`: `planned_part is null or planned_date is not null`), `tasks.place_need text not null default 'anywhere'` (check in `'home','anywhere'`), `tasks.someday_until date null`.
- Produces columns: `user_settings.places jsonb not null default '[]'`, `user_settings.duties jsonb not null default '[]'`, `user_settings.usual_week jsonb null` (null = derive from work hours), `user_settings.week_plan_day smallint not null default 0` (check between 0 and 6).
- Produces table: `public.day_setups (user_id uuid not null default auth.uid() references auth.users (id) on delete cascade, date date not null, place_id text null, duty_ids text[] not null default '{}', source text not null default 'user' check in ('suggested','user'), updated_at timestamptz not null default now(), primary key (user_id, date))` with RLS on and four own-row policies (select, insert, update, delete: `auth.uid() = user_id`), plus an index on `(user_id, date)` covered by the key.

- [ ] **Step 1: Write the pgTAP test** `plan_my_week.test.sql` with `plan(8)`:
  - `has_column('public','tasks','planned_date')`, same for `planned_part`, `place_need`, `someday_until`
  - `throws_ok` inserting a task with `planned_part = 'evening'` and no `planned_date` (constraint `tasks_planned_part_needs_date`)
  - `throws_ok` inserting `place_need = 'office'`
  - as user 1, `is(count(*))` on `day_setups` sees only own rows after both users insert one
  - `throws_ok` user 1 inserting a `day_setups` row for user 2
- [ ] **Step 2: Run** `npm run db:test` (needs Docker and `npx supabase start`). Expected: FAIL on the missing columns. If Docker is not available in this environment, say so in the pull request and continue; the SQL is still reviewed.
- [ ] **Step 3: Write the migration** with the columns, constraint, table, RLS and policies above, each block commented like `20261115000000_task_time_windows.sql`.
- [ ] **Step 4: Add the `delete_account` assertion** for `day_setups`.
- [ ] **Step 5: Run** `npm run db:test`. Expected: PASS (or noted as not runnable).
- [ ] **Step 6: Commit** `feat(db): plan-my-week columns and day_setups table`

### Task 2: Domain types, fixtures, app types and demo backend

**Files:**
- Modify: `supabase/functions/_shared/domain/task.ts`
- Modify: `supabase/functions/_shared/domain/testing/makeTask.ts`
- Modify: `src/lib/types.ts` (re-exports; `UserSettings` gains `places: unknown; duties: unknown; usual_week: unknown | null; week_plan_day: number`, typed as raw JSON because the domain parsers own validation)
- Modify: `src/lib/demo/demoStore.ts` (`demoTables.day_setups = []`; `withTableDefaults("user_settings")` adds `places: [], duties: [], usual_week: null, week_plan_day: 0`; tasks get `planned_date: null, planned_part: null, place_need: "anywhere", someday_until: null` through `taskFromDraft`)
- Modify: `src/lib/demo/demoBackend.ts` only if it lists tables explicitly
- Test: `supabase/functions/_shared/domain/__tests__/task.test.ts` (create)

**Interfaces:**
- Produces in `@domain/task`: `DAY_PARTS = ["morning","afternoon","evening"] as const`, `type DayPart`, `PLACE_NEEDS = ["home","anywhere"] as const`, `type PlaceNeed`; `Task` gains `planned_date: string | null`, `planned_part: DayPart | null`, `place_need: PlaceNeed`, `someday_until: string | null`.

- [ ] **Step 1: Write the failing test** `task.test.ts`: `makeTask()` has `planned_date === null`, `planned_part === null`, `place_need === "anywhere"`, `someday_until === null`; `DAY_PARTS` equals `["morning","afternoon","evening"]`.
- [ ] **Step 2: Run** `npx jest supabase/functions/_shared/domain/__tests__/task.test.ts`. Expected: FAIL (type error or missing fields).
- [ ] **Step 3: Add the constants, types, fields and fixture defaults; update `src/lib/types.ts` and the demo store.**
- [ ] **Step 4: Run** `npm run typecheck && npm test`. Expected: PASS, every existing test still green.
- [ ] **Step 5: Commit** `feat(domain): task fields for planned day, part and place`

### Task 3: Parts of the day (`@domain/dayParts`)

**Files:**
- Create: `supabase/functions/_shared/domain/dayParts.ts`
- Test: `supabase/functions/_shared/domain/__tests__/dayParts.test.ts`

**Interfaces:**
- Consumes: `DayPart`, `TaskTiming`, `Task` from `@domain/task`.
- Produces:
  - `DAY_PART_HOURS: Record<DayPart, { start: number; end: number }>` = morning 6–12, afternoon 12–18, evening 18–23
  - `partMinutes(part: DayPart): number`
  - `partForHour(hour: number): DayPart | null` (null before 6 and from 23)
  - `partForTiming(timing: TaskTiming): DayPart | null` (before_work → morning, after_work → evening, anytime → null)
  - `partForTask(task: Pick<Task, "planned_part" | "scheduled_time" | "timing">): DayPart | null` (planned_part, else the part of `scheduled_time`'s hour, else `partForTiming`)
  - `interface BusyBlock { start: string; end: string }` ("HH:MM", same day)
  - `overlapMinutes(block: BusyBlock, part: DayPart): number`

- [ ] **Step 1: Write failing tests:** `partMinutes("evening") === 300`; `partForHour(5) === null`, `partForHour(12) === "afternoon"`, `partForHour(23) === null`; `partForTiming("after_work") === "evening"`; `partForTask(makeTask({ scheduled_time: "07:30" })) === "morning"`; `partForTask(makeTask({ planned_part: "afternoon", scheduled_time: "20:00" })) === "afternoon"`; `overlapMinutes({ start: "17:00", end: "19:30" }, "evening") === 90`; a block ending before it starts overlaps 0.
- [ ] **Step 2: Run** `npx jest dayParts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** in `dayParts.ts`.
- [ ] **Step 4: Run** `npx jest dayParts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(domain): parts of the day`

### Task 4: Usual week (`@domain/usualWeek`)

**Files:**
- Create: `supabase/functions/_shared/domain/usualWeek.ts`
- Test: `supabase/functions/_shared/domain/__tests__/usualWeek.test.ts`

**Interfaces:**
- Consumes: `DayPart`, `DAY_PART_HOURS` from `dayParts.ts`; `weekdayIndex` from `dates.ts`.
- Produces:
  - `interface UsualWeekDay { workDay: boolean; startHour: number; endHour: number }`
  - `type UsualWeek = UsualWeekDay[]` (always 7 entries, index = `weekdayIndex`)
  - `defaultUsualWeek(workStartHour: number, workEndHour: number): UsualWeek` (Monday–Friday work days)
  - `parseUsualWeek(value: unknown, fallback: UsualWeek): UsualWeek` (fallback when not an array of 7 valid days; hours 0–23, `endHour > startHour`)
  - `workMinutesInPart(week: UsualWeek, dateKey: string, part: DayPart): number`

- [ ] **Step 1: Write failing tests:** `defaultUsualWeek(9, 18)[0].workDay === false` (Sunday) and `[1].workDay === true`; `workMinutesInPart(week, "2026-12-02", "morning") === 180` (Wednesday, 9–12); `"afternoon" === 360`; `"evening" === 0`; Saturday `"2026-12-05"` morning `=== 0`; `parseUsualWeek("nonsense", fallback) === fallback`; an array of 6 days returns the fallback; a day with `endHour <= startHour` returns the fallback.
- [ ] **Step 2: Run** `npx jest usualWeek`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest usualWeek`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(domain): usual week`

### Task 5: Places, duties and day setups (`@domain/places`, `@domain/daySetup`)

**Files:**
- Create: `supabase/functions/_shared/domain/places.ts`
- Create: `supabase/functions/_shared/domain/daySetup.ts`
- Test: `__tests__/places.test.ts`, `__tests__/daySetup.test.ts`

**Interfaces:**
- Produces in `places.ts`:
  - `HOME_PLACE_ID = "home"`
  - `PLACE_LIMITS = { nameMaxLength: 30, maxPlaces: 10, maxDuties: 10, minDutyMinutes: 5, maxDutyMinutes: 480 }`
  - `interface Place { id: string; name: string }`, `interface Duty { id: string; name: string; minutes: number }`
  - `parsePlaces(value: unknown): Place[]` and `parseDuties(value: unknown): Duty[]`: drop invalid entries, trim names, drop empty names and duplicate ids, cap the count, never include `HOME_PLACE_ID` (Home is implicit)
- Produces in `daySetup.ts`:
  - `interface DaySetup { date: string; placeId: string | null; dutyIds: string[]; source: "suggested" | "user" }` (`placeId` null = Home)
  - `setupFor(setups: DaySetup[], dateKey: string): DaySetup` (a missing day is Home, no duties, source "user")
  - `whereForPart(setups: DaySetup[], dateKey: string, part: DayPart): "home" | "away"` (evening: that day's place; morning: the previous day's place, because that is where the user slept; afternoon: that day's place)
  - `dutyMinutes(setup: DaySetup, duties: Duty[]): number` (sum of known duty ids; unknown ids count 0)

- [ ] **Step 1: Write failing tests:** `parsePlaces([{ id: "luigi", name: " Luigi's " }, { id: "luigi", name: "x" }, { id: "home", name: "Home" }, 3])` equals `[{ id: "luigi", name: "Luigi's" }]`; `parseDuties([{ id: "bruno", name: "Bruno with me", minutes: 60 }, { id: "z", name: "", minutes: 10 }, { id: "y", name: "Long", minutes: 9999 }])` keeps only bruno; `parsePlaces(null)` is `[]`. `whereForPart([{ date: "2026-12-02", placeId: "luigi", dutyIds: [], source: "user" }], "2026-12-03", "morning") === "away"` and `"evening" === "home"`; `dutyMinutes` with an unknown id counts 0.
- [ ] **Step 2: Run** `npx jest places daySetup`. Expected: FAIL.
- [ ] **Step 3: Implement both files.**
- [ ] **Step 4: Run** `npx jest places daySetup`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(domain): places, duties and day setups`

### Task 6: The planner (`@domain/weekPlan`)

**Files:**
- Create: `supabase/functions/_shared/domain/weekPlan.ts`
- Test: `supabase/functions/_shared/domain/__tests__/weekPlan.test.ts`

**Interfaces:**
- Consumes: `rankTasks`, `taskMinutes` from `doNow.ts`; `PaceModel` from `pace.ts`; everything Tasks 3–5 produce.
- Produces:
  - `WEEK_PLAN_POLICY = { fillRatio: 0.6 }`
  - `type PlanReason = "deadline" | "home_day" | "preferred_part" | "free_part"`
  - `interface PlanPlacement { taskId: string; date: string; part: DayPart; reason: PlanReason }`
  - `interface WeekPlanInput { tasks: Task[]; dates: string[]; todayKey: string; nowHour: number; usualWeek: UsualWeek; setups: DaySetup[]; duties: Duty[]; busy: Record<string, BusyBlock[]>; paceModel?: PaceModel }`
  - `interface WeekPlanResult { placements: PlanPlacement[]; unplaced: string[] }`
  - `isPlannable(task: Task): boolean` (pending, `planned_date` null, and no fixed day: `due_date` null or `due_kind === "by"`)
  - `partCapacity(input: WeekPlanInput, dateKey: string, part: DayPart): number` (minutes before tasks)
  - `planWeek(input: WeekPlanInput): WeekPlanResult`

Algorithm the signature does not fix:

```
capacity(date, part) =
  0 if date == todayKey and DAY_PART_HOURS[part].end <= nowHour
  else floor((partMinutes(part) − workMinutesInPart − Σ overlapMinutes(busy[date])) × fillRatio)
       − (part == "evening" ? dutyMinutes(setupFor(date)) : 0)
  then minus taskMinutes of every pending task already on that date and part
  (planned_date == date, or a fixed "on" day == date; part from partForTask, default "evening")
  floored at 0

order = rankTasks(tasks.filter(isPlannable), { todayKey, energy: "medium", currentTiming: "anytime", paceModel }, "longest_first")

for task in order:
  minutes = taskMinutes(task, { paceModel })
  lastDate = task.due_kind == "by" ? task.due_date : last of dates
  candidates = dates ≤ lastDate (if none, the first date only)
  partOrder = [partForTiming(task.timing)] then the rest of DAY_PARTS, without nulls or repeats;
              for energy_level "high", "evening" moves last
  first (date, part) in candidates × partOrder where
        capacity ≥ minutes and (task.place_need != "home" or whereForPart(...) == "home")
  → placement, capacity −= minutes
    reason: "deadline" if due_kind "by", else "home_day" if place_need "home",
            else "preferred_part" if part == partForTiming(timing), else "free_part"
  none → unplaced
```

- [ ] **Step 1: Write failing tests** (fixtures: Wednesday 2 Dec 2026 to Sunday 6 Dec, `nowHour: 8`, `defaultUsualWeek(9, 18)`):
  - `places a 30-minute task on the first evening with room` → `{ date: "2026-12-02", part: "evening", reason: "free_part" }`
  - `respects a deadline`: a `by` task due `2026-12-03` is never placed after the 3rd; reason `"deadline"`
  - `keeps home tasks at home`: setups with 2 Dec away at "luigi" → a home task is not placed on 2 Dec evening nor 3 Dec morning
  - `leaves slack`: four 60-minute tasks on a weekday evening (capacity 180) → three placed on the 2nd, the fourth on the 3rd
  - `subtracts duties from the evening`: a 60-minute "bruno" duty on 2 Dec → capacity 120
  - `subtracts calendar busy time`: busy `{ "2026-12-02": [{ start: "18:00", end: "20:00" }] }` → evening capacity 108
  - `skips parts already over today`: `nowHour: 19` → nothing on 2 Dec morning or afternoon
  - Review Focus 1: `leaves a 240-minute task unplaced when no part has room`
  - Review Focus 2: `places a home task on Saturday when every evening is away`
  - Review Focus 4: `places an overdue deadline on the first date`
  - `ignores tasks that are done, someday, already planned, or have a fixed day`
- [ ] **Step 2: Run** `npx jest weekPlan`. Expected: FAIL.
- [ ] **Step 3: Implement** `weekPlan.ts` following the algorithm above.
- [ ] **Step 4: Run** `npx jest weekPlan`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(domain): week planner`

### Task 7: Patches

**Files:**
- Modify: `supabase/functions/_shared/domain/taskPatch.ts`
- Test: `supabase/functions/_shared/domain/__tests__/taskPatch.test.ts`

**Interfaces:**
- Produces: `TaskPatch` also allows `planned_date`, `planned_part`, `place_need`, `someday_until`; `planPatch(dateKey: string, part: DayPart | null): TaskPatch` → `{ planned_date, planned_part }`; `UNPLAN_PATCH: TaskPatch` → both null; `PARK_PATCH` also clears `planned_date` and `planned_part`; `parkUntilPatch(dateKey: string): TaskPatch` → `PARK_PATCH` plus `someday_until`; `UNPARK_PATCH` also clears `someday_until`.

- [ ] **Step 1: Write failing tests** for each value above (exact objects with `toEqual`).
- [ ] **Step 2: Run** `npx jest taskPatch`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest taskPatch`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(domain): plan and unplan patches`

### Task 8: Privacy pages, Deno check and pull request

**Files:**
- Modify: `docs/privacy.html`, `docs/it/privacy.html` ("What PaceTasks stores" table: the tasks row adds "the day and part of day you plan a task for, whether it needs you at home, and a date to bring a parked task back"; a new row "Your week: places and duties you name, and where you are and which duties apply on each day you set up" — purpose "To plan your week around where you will be"; kept until you delete it or your account)

- [ ] **Step 1: Update both pages** (Italian copy written in Italian, same structure).
- [ ] **Step 2: Run** `cd supabase/functions && deno task test && deno task check`. Expected: PASS. (Install Deno with `npm i -g deno` if missing.)
- [ ] **Step 3: Run** `npm run verify`. Expected: PASS; the journey is unchanged.
- [ ] **Step 4: Commit** `docs(privacy): plan-my-week data`
- [ ] **Step 5: Push the branch and open a pull request** titled "Plan my week, part 1: data and planning rules", body: what changed, the test commands run and their result, anything not run (pgTAP without Docker), and a link to the spec. Do not merge.
