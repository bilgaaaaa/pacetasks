# Plan my week: design

Date: 1 December 2026 · Owner: Bilge · Status: draft for approval

## 1. Why

PaceTasks promises "Tell me what I need to do. PaceTasks figures out how to fit it into my life." Today it only keeps that promise for people with the same day every day: free time comes from one work start and end hour (`user_settings.work_start_hour` / `work_end_hour`, `@domain/timing`), and "Fit my time" and "Decide for me" never look at the calendar. Bilge, the first user, doesn't use her own app for exactly this reason: her evenings change with her ex-partner's shift rota (who has the dog), nights at her boyfriend's, and a job change in January.

The new shape: **one list of what needs to be done, and a weekly plan that the app suggests and the user adjusts.** The app plans by day and part of day, shows the week and the month, lets any task move to another day, and learns the user's routine so planning gets quicker every week. It must stay simple: fewer places to look than today, not more.

This also widens the audience from "fixed 9-to-5" to anyone with an irregular week: shift workers, shared custody, partners on rotas.

## 2. Goals, non-goals, anti-goals

**Goals**
- A **To do** list that holds everything not yet planned, plus Someday.
- **Plan my week**: once a week (Sunday by default, any time by hand) the user confirms what each day looks like, and the app proposes which tasks go on which day and part of day (morning, afternoon, evening), with a short reason for each.
- **Replan** the rest of the week in one tap when life changes mid-week.
- A **Plan** tab with week and month views; any task can be moved to another day from either.
- **Learns the routine**: where the user usually is on each weekday, which duties usually fall on which days, when repeating tasks usually get done, how long tasks really take.
- **Simpler navigation**: three tabs (Today, Plan, To do), a profile button and a settings button.

**Non-goals (this project)**
- Exact time blocks ("19:00–20:00"). Only tasks that already have a fixed start time keep one.
- Shared plans between people, or writing to anyone's calendar.
- Drag and drop in the month grid (moving is tap → pick a day; drag can come later).
- Android.

**Anti-goals (failure even if it works)**
- A plan that fills every free minute. The plan leaves slack; an overfull day is worse than an unplanned task.
- Planning that needs daily upkeep. Setting up the week must take about a minute.
- AI that writes to the database or decides dates by itself.
- Today getting busier than it is now.

## 3. Constraints from the project

- Expo SDK 58, React Native, TypeScript; Supabase with RLS; conventions in `.cursor/rules/pacetasks.mdc` apply to all new code (pure rules in `@domain/` with tests, one hook per feature, wording in `*Copy.ts`, colours from the theme, the text-only pill tab bar, `useSheetHandoff` between sheets, `useTasks` mutations never throw).
- Tasks are created only through `public.create_task`; moves go through `@domain/taskPatch`.
- **AI rule:** AI output is a proposal, schema-validated, never writes to the database, never computes dates.
- **Same rule on every surface:** `isPendingToday` is mirrored in `mac/Deskfocus/PaceTasks/PaceTasksSource.swift` and `targets/deskfocus/_shared/PaceTasksFeed.swift`, and Siri's "today" uses `@domain/todayTasks`. A change to what Today means changes all four together.
- New user data: a new table references `auth.users (id) on delete cascade`, gets a line in `supabase/tests/database/delete_account.test.sql`, and `docs/privacy.html` (and `docs/it/privacy.html`) is updated in the same change.
- Wording in English, Italian and Turkish (`src/i18n`).
- `npm run verify` (typecheck, Jest, filmed journey) must pass; the journey is updated when labels it uses change.
- AI must be free to run: Brain Dump already uses Apple's on-device model (`modules/on-device-ai`, iOS 26), with the rules parser as the fallback.
- `docs/` is the public website, so specs live in `design/specs/`, not `docs/`.

## 4. Approaches considered

1. **Add to what's there.** New To do list, Plan my week sheet and month screen next to the current Today, Pace, DeskFocus and Settings tabs. Fastest, lowest risk before launch, but Today already has a hero card, week strip, calendars switch, carried-over row, filters, Weekly Reset and Upcoming, and the app gets busier. Works against "simple".
2. **Reorganize the app around the plan.** Three tabs (Today, Plan, To do); existing helpers fold into them; Pace and account move behind a profile button, app settings and DeskFocus behind a settings button. More work, touches most screens, gives the simple app. **Chosen by Bilge.**
3. **Plan on the Mac, do on the phone.** Dropped: planning happens on Sunday wherever the user is, so it has to work on the phone.

For the planning engine: **rules in `@domain` do the fitting; the on-device model only reads the user's words and phrases reasons.** A cloud model planning everything was dropped (cost per plan, calendar details leaving the phone, no provider chosen); rules only, with no AI at all, stays as the free fallback.

## 5. Design

### 5.1 Navigation and screens

```
┌──────────────────────────────┐
│ (●) Bilge            ⚙︎       │  profile photo button · settings button (on every tab)
│                              │
│  …tab content…               │
│                              │
│ [ TODAY ]  PLAN   TO DO      │  text-only pill tab bar, unchanged style
└──────────────────────────────┘
```

- **Today**: the day setup chip at the top ("Home · Bruno with me", tap to change), then today's tasks grouped Morning / Afternoon / Evening with the day's calendar events in their part of day, then one **What now?** button (opens the existing chooser: "Decide for me" and "Fit my time"). Add bar and Brain Dump microphone stay at the bottom. Removed from Today: hero card (its encouraging line moves above the list, shorter), week strip, day swipe, calendars switch (events always show; can be turned off in Settings), filters (moved into Plan's day view), Upcoming link.
- **Plan**: a **Week / Month** switch.
  - Week: seven rows, one per day: the day setup (place and duties), calendar events, and planned tasks by part of day. The **Plan my week** button sits on top; after a plan exists it reads **Replan the rest of the week**.
  - Month: a Monday-first grid (`src/lib/dayPicker.ts` math) with a count per day and a marker for away days; tapping a day opens that day's list.
  - Any task row in Plan: tap → **Move** → day picker (with part of day) or **Back to To do**.
- **To do**: everything pending with no planned day and no fixed day, grouped by deadline first ("This week", "Later", "No deadline"), each row showing size and "home only" if it needs home. **Someday** sits collapsed at the bottom; each parked task can carry a "bring back on" date.
- **Profile window** (photo button): photo (chosen from the library, kept on the device), name and email (the current account flow from `AccountCard` / `AccountSheet`), Pro status and subscription, **Your pace** (today's Stats tab and My Pace), Your data (privacy, delete account).
- **Settings window** (gear): look, language, reminders, timer and haptics, Pomodoro, **Your usual week** (replaces "Work schedule": work days and hours per weekday), **Places and duties**, **Calendars and widget** (today's DeskFocus tab content).
- Both windows open as full-screen modals with a close button, not as tabs. The widget's `pacetasks://deskfocus-settings` link opens the Settings window on Calendars and widget.

### 5.2 Concepts and data

- **Place**: where the user is. Each user has **Home** (always there, cannot be deleted) and their own away places ("Luigi's", "Alex's"). A day's place is where they spend that evening and the next morning.
- **Duty**: something that takes time out of a day wherever they are ("Bruno with me", 60 minutes). User-defined, each with a number of minutes.
- **Day setup**: for one date, the place and the duties. Suggested by the app, confirmed by the user.
- **Where a task can be done**: `home` (needs home) or `anywhere` (default).
- **Planned day and part**: where the plan put a task. Separate from `due_date` / `due_kind`, which stay the user's own constraints (an exact day, or a deadline).

Schema (one migration per phase, mirrored in `@domain/task` and new domain types):
- `tasks`: `planned_date date null`, `planned_part text null check in ('morning','afternoon','evening')`, `place_need text not null default 'anywhere' check in ('home','anywhere')`, `someday_until date null`.
- `user_settings`: `places jsonb not null default '[]'` (id, name), `duties jsonb not null default '[]'` (id, name, minutes), `usual_week jsonb` (per weekday: work day or not, start and end hour; seeded from the current `work_start_hour` / `work_end_hour`), `week_plan_day smallint default 0` (Sunday). Validated by a pure domain module.
- `day_setups` (new table): `user_id` (cascade), `date`, `place_id text` (null = Home), `duty_ids text[]`, `source text check in ('suggested','user')`, primary key (user_id, date). RLS like `tasks`.

**What Today means after this change:** a pending task is on Today when its `planned_date` is today, or its fixed day (`due_kind = 'on'`, which includes every repeating occurrence) is today or already past. A deadline (`by`) task with no planned day is **not** on Today any more; it waits in To do. The rule lives in `@domain/todayTasks`, and the two Swift copies and Siri follow it in the same change.

**Unfinished tasks:** a task whose `planned_date` is before today and is not done goes back to To do when the app opens on a new day (`planned_date` and `planned_part` cleared through `unplanPatch`, chosen by a pure `selectUnfinishedPlanned`, the way rollover works now). Today shows one line, "3 tasks from yesterday went back to To do", with **Plan them**. This replaces the carried-over card. A missed fixed-day task stays on Today as overdue, as now.

**Calendars that count as busy:** each calendar in Settings → Calendars and widget gets a **Counts as my busy time** switch, on by default for the user's own calendars and off for calendars they can't edit (shared or subscribed, `allowsContentModifications == false` in EventKit). A calendar linked to a duty (section 5.4) never counts as busy. Without this, another person's shifts would look like the user's own busy time.

**Weekly prompt:** a quiet notification on the plan day at the daily check-in time ("Plan your week"), added to `planReminders` as a new kind, with its own switch.

### 5.3 The planner (`@domain/weekPlan`, pure)

Input: pending tasks, the dates to plan, each date's setup (place, duties), the usual week (work hours), the calendar's busy minutes per part of day (from `fetchCalendarItems`, all-day events ignored), and tasks already fixed on a day.

1. **Capacity** per day and part: the part's length minus work, calendar events and duty minutes, times a slack factor (`WEEK_PLAN_POLICY.fillRatio`, start at 0.6). Morning 6–12, afternoon 12–18, evening 18–23 (policy constants). A work part has no capacity.
2. **Order** tasks with the existing `rankTasks` keys (overdue and deadline first, then priority, firm before maybe, energy), then longest first so big tasks find room.
3. **Place** each task in the earliest part that has room and fits: before its deadline, `home` tasks only where the user is at home (an away place's evening and the next morning are away), energy (high-energy tasks not in the evening when possible), its `timing` preference (before_work → morning, after_work → evening).
4. Tasks that don't fit stay in To do and are listed: "Didn't fit this week: 2".
5. Each placement carries a **reason code** (`deadline`, `home_day`, `free_evening`, `usual_day`, `short_gap`…) that `weekPlanCopy.ts` turns into a sentence.

The result is a proposal. The Plan my week sheet shows it day by day; the user can move or remove any line, then **Apply** writes `planned_date` / `planned_part` through new patches in `@domain/taskPatch` (`planPatch`, `unplanPatch`) with `updateMany`. **Replan** runs the same function from today on, keeping tasks the user moved by hand this week.

### 5.4 Learning the routine (`@domain/routine`, pure, no AI)

- **Day setups:** for each weekday, the place and duties confirmed on that weekday in the last 8 weeks; once one wins at least 3 of the last 4, it is suggested for the next week (source `suggested`).
- **Repeating tasks:** the weekday and part they were completed on most often (from `completed_at`, like `paceInsights`) become a placement preference (reason `usual_day`).
- **Durations:** the existing `taskHistory` medians replace the estimate where there is history.
- **Linked calendar (Settings → Places and duties):** the user can link a calendar to a duty and optional words ("CA N" → "Bruno with me"). An event matching it on a day suggests that duty, and asks for the place. This is how the ex-partner's night shifts become suggestions.

Nothing is suggested before there is enough history (thresholds in `ROUTINE_POLICY`), like My Pace.

### 5.5 AI (on-device, Pro)

- **Tell me about your week:** in the Plan my week sheet, the user types or dictates ("Wednesday and Saturday I have Bruno at Luigi's, Sunday at Alex's") in English, Italian or Turkish. Apple's on-device model turns it into day setups, checked against a zod schema and the user's own place and duty names; dates are described, never computed (same pattern as Brain Dump's `resolveDate`). The rules parser handles the same sentences without AI as the fallback.
- **Reasons:** the reason codes are always shown as plain sentences from the copy file; the model is never needed for them.
- Gating through `requirePro` with new `ProFeature` values (`planWeek`, `replan`, `weekInWords`, `routineSuggestions`).

**Free and Pro (decided by Bilge):**
- **Free:** To do and Someday, Today, the Plan tab's week and month views, moving tasks by hand, day setups set by hand, places and duties, linked calendars and the suggestions they make.
- **Pro:** Plan my week (the suggested plan), Replan, "Tell me about your week", routine suggestions. The 7-day trial lets every new user run at least one Plan my week.
- A free user who taps **Plan my week** sees the paywall with a reason from `PRO_FEATURE_REASONS`; the button stays visible so they know it exists.

### 5.6 What happens to existing features

| Today | After |
|---|---|
| Hero card, "Pick my next task" | Short line above the list; **What now?** button opens the same chooser |
| Week strip, day swipe, Upcoming sheet | Plan tab |
| Calendars switch | Events always in their part of day; a Settings switch hides them |
| Carried over (rollover) | Unfinished tasks return to To do; one line on Today |
| Weekly Reset | First step of Plan my week, same rules (`@domain/weeklyReset`) |
| Filters and grouping | Plan's day view |
| Someday sheet | Section at the bottom of To do, with "bring back on" |
| Pace tab | Profile window |
| DeskFocus tab | Settings window, Calendars and widget |
| Work schedule setting | Your usual week |
| "Before work / after work" wording | Morning / evening. The `timing` column stays for now as the task's preference (Brain Dump and Siri still set it) and is retired after launch |

### 5.7 Other surfaces

Siri's "today" and "what's next" use the new Today rule automatically (shared domain). The iPhone widget (`PaceTasksFeed.swift`) and the Mac app (`PaceTasksSource.swift`) get the same rule and select `planned_date` too. Brain Dump keeps creating tasks into To do; a task with a stated day still gets `due_date`.

### 5.8 Privacy and account deletion

`day_setups`, places, duties and the new task columns are listed in `docs/privacy.html` and its Italian copy; `delete_account` removes them through the cascade, with a pgTAP line. The profile photo stays on the device and is removed with "Delete my data".

### 5.9 Testing

- Jest for every new pure module (`weekPlan`, `routine`, `usualWeek`, `daySetup`, new patches, the new Today rule) with fixtures in `domain/testing/`.
- pgTAP for the migration, RLS on `day_setups` and the delete cascade.
- The filmed journey is rewritten for the new tabs: open To do, add two tasks, run Plan my week, apply, move one task in Month, open Today, open Profile and Settings.
- Web demo backend (`src/lib/demo/`) supports the new columns and table.

## 6. Delivery in phases

Each phase is one pull request that passes `npm run verify` and leaves the app working.

1. **Foundation (no visible change):** migration and domain types; `@domain/weekPlan`, `@domain/usualWeek`, `@domain/daySetup` and their tests; `planPatch` / `unplanPatch`; demo backend; privacy pages for the new columns and table.
2. **Navigation and To do:** three tabs; profile window (photo, account, Pro, pace, data); settings window (settings and DeskFocus content); To do tab with Someday and "bring back on"; Today simplified; the new Today rule on every surface (TypeScript, both Swift copies, Siri) together with To do, so no task is ever out of sight; unfinished tasks back to To do each morning and parked tasks back on their date; a task in To do can be put on a day by hand; a simple 14-day Plan list; journey updated.
3. **Plan tab:** places and duties, usual week, calendars that count as busy; week and month views; moving tasks; Plan my week sheet (Weekly Reset step, day setups, proposal, apply); Replan; weekly prompt.
4. **Routine and AI:** `@domain/routine` suggestions, linked calendar, "Tell me about your week" (on-device model plus rules fallback), Pro gating.
5. **Finish:** wording in three languages, App Store text and screenshots (`store.config.json`, `design/store/`), README and `.cursor/rules/pacetasks.mdc` brought up to date.

## 7. Decisions

**Decided by Bilge:** approach 2; plan by day and part of day, not exact times; full month view with moving tasks to another day; learns the routine; simple and easy to use; Bruno with her can be at her home or at Luigi's, independent of place; app settings behind a button that opens a new window; a profile button with a photo for all profile settings; AI is a paid feature (October decision).

**My calls (check these):** device-only profile photo; places and duties in `user_settings` as validated JSON; `timing` kept until after launch; unfinished tasks return to To do instead of staying on Today; deadline tasks leave Today until planned; shared calendars don't count as your busy time unless switched on; a weekly "Plan your week" notification; fill ratio 0.6 (plans use 60% of free time); drag and drop left out; part-of-day hours 6–12–18–23.

**Left to the builder:** component structure inside each tab, animation, exact copy wording within the copy files' style, how the month grid scrolls, and test fixture shapes.

**Decided by Bilge (1 Dec):** Plan my week and Replan are Pro; linked calendars are free (section 5.5).
