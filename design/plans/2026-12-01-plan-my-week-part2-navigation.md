# Plan my week, part 2: new navigation, To do, profile and settings windows — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the app into Today, Plan and To do tabs, with a profile button (photo) and a settings button that each open their own window, and change what Today means on every surface so that nothing is ever out of sight.

**Architecture:** The shared rule in `@domain/todayTasks` splits every pending task into exactly one of Today, To do or a later day. Screens read it through `useTasks()`; Siri, the iPhone widget and the Mac app follow the same rule. Two full-screen windows (React Native `Modal`, `pageSheet`) replace the Pace, DeskFocus and Settings tabs. The Plan tab is a simple 14-day list in this part; week and month views come in part 3.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, `@react-navigation/bottom-tabs`, Supabase, Jest, Playwright journey; new: `expo-image-picker`, `expo-file-system`.

**Spec:** `design/specs/2026-12-01-plan-my-week-design.md` (sections 5.1, 5.2 "What Today means" and "Unfinished tasks", 5.6, 5.7, phase 2 of section 6). Depends on part 1 (`design/plans/2026-12-01-plan-my-week-part1-foundation.md`) being merged or being the base branch.

## Global Constraints

- Follow `.cursor/rules/pacetasks.mdc` (screens dumb, one hook per feature, wording only in `src/lib/*Copy.ts` through `t()`, colours only from the theme via `makeStyles`, `useSheetHandoff` when one sheet opens another, `useTasks` mutations never throw, `Button` for sheet buttons, `TextField` for inputs).
- The tab bar stays the text-only `PillTabBar`; tab labels: "Today", "Plan", "To do" (Italian "Oggi", "Piano", "Da fare"; Turkish "Bugün", "Plan", "Yapılacaklar").
- Every user-facing string exists in English, Italian and Turkish, following the existing `src/i18n` pattern.
- Every exported function or component has a 1–2 sentence comment saying why; logs use the existing `[hookName]` prefix style with `console.warn` for failures.
- Tasks are created only through `create_task`; moves only through `@domain/taskPatch` (`planPatch`, `UNPLAN_PATCH`, `reschedulePatch`, `PARK_PATCH`, `parkUntilPatch`, `UNPARK_PATCH`).
- When a label the journey uses changes, `e2e/todayJourney.mjs` changes in the same commit.
- Unused code left behind by this change is deleted, with its copy and tests, so nothing dead remains.

## Review Focus

1. Every pending task is in exactly one of Today, To do or a later day, including `due_kind` null with a date, `by` deadlines in the past, and `planned_date` in the past.
2. Opening the app on a new day returns yesterday's unfinished planned tasks to To do exactly once, even if the app is opened twice quickly or Realtime echoes the update.
3. A task added from Today lands on Today; a task added from To do lands in To do; a Brain Dump task with a stated day lands on that day.
4. The widget link `pacetasks://deskfocus-settings` opens the Settings window on Calendars and widget, also when the app was closed.
5. "Delete my data" also removes the profile photo, and a signed-out user sees initials or a plain circle, never a broken image.

---

### Task 1: What Today, To do and a later day mean

**Files:**
- Modify: `supabase/functions/_shared/domain/todayTasks.ts`
- Test: `supabase/functions/_shared/domain/__tests__/todayTasks.test.ts`

**Interfaces:**
- Consumes: `DayPart`, `DAY_PARTS` (`@domain/task`); `partForTask` (`@domain/dayParts`); `startOfWeek`, `addDays` (`@domain/dates`).
- Produces (names kept where callers exist):
  - `isPendingToday(task, todayKey): boolean` — pending and (`planned_date` set ? `planned_date <= todayKey` : a fixed day, i.e. `due_date` set and `due_kind !== "by"`, with `due_date <= todayKey`)
  - `isInTodo(task, todayKey): boolean` — pending, `planned_date` null, and `due_date` null or `due_kind === "by"`
  - `isUpcoming(task, todayKey): boolean` — pending and neither of the above
  - `selectTodayByPart(tasks, todayKey): { parts: Record<DayPart, Task[]>; anytime: Task[]; done: Task[] }` (part from `partForTask`)
  - `selectTodayTasks` keeps its shape for Siri (`pending` = all of `selectTodayByPart` in morning → afternoon → evening → anytime order)
  - `interface TodoGroups { thisWeek: Task[]; later: Task[]; noDeadline: Task[] }`; `selectTodoTasks(tasks, todayKey): TodoGroups` (`by` deadline on or before this week's Sunday → `thisWeek`, sorted by deadline; later deadlines → `later`; no date → `noDeadline`, newest first)
  - `selectUnfinishedPlanned(tasks, todayKey): Task[]` — pending with `planned_date < todayKey`
  - `selectSomedayDue(tasks, todayKey): Task[]` — someday with `someday_until <= todayKey`

- [ ] **Step 1: Write failing tests**, including Review Focus 1 as `every pending task is in exactly one list` over a table of tasks (no date; `on` past/today/future; `by` past/today/future; `due_kind` null with a date; planned past/today/future, with and without a fixed day). Also: `a deadline task waits in To do, not Today`; `selectTodoTasks puts a deadline on this Sunday in thisWeek`; `selectUnfinishedPlanned finds yesterday's planned task only`.
- [ ] **Step 2: Run** `npx jest todayTasks`. Expected: FAIL on the new rule.
- [ ] **Step 3: Implement**, updating every existing caller that relied on deadlines being on Today (`grep -rn "isPendingToday\|selectTodayTasks\|isUpcoming" src supabase`).
- [ ] **Step 4: Run** `npm test && cd supabase/functions && deno task test`. Expected: PASS (Siri tests updated where a deadline task used to count as today).
- [ ] **Step 5: Commit** `feat(domain): Today, To do and later days split every pending task`

### Task 2: The same rule in the iPhone widget and the Mac app

**Files:**
- Modify: `targets/deskfocus/_shared/PaceTasksFeed.swift` (decode `planned_date`; rule as Task 1)
- Modify: `mac/Deskfocus/PaceTasks/PaceTasksSource.swift` (select adds `planned_date`; the day a row counts for is `planned_date ?? due_date` with the same `by` rule)

- [ ] **Step 1: Change both files**, keeping their "Same rule as `isPendingToday`" comments true.
- [ ] **Step 2: Verify** what can be verified here: `swiftc -parse` on both files if a Swift toolchain exists; otherwise read the diff against Task 1's rule line by line and say in the pull request that the Swift was not compiled in this environment.
- [ ] **Step 3: Commit** `feat(widget,mac): follow the planned day`

### Task 3: Creating a task with its plan

**Files:**
- Create: `supabase/migrations/20261202000000_create_task_plan_fields.sql` (replaces `public.create_task` from `20261116000000_task_repeats.sql`, unchanged except it also reads `planned_date`, `planned_part`, `place_need` from the draft)
- Modify: `supabase/tests/database/create_task.test.sql` (a draft with `planned_date` and `planned_part` keeps them; `planned_part` without `planned_date` is rejected)
- Modify: `supabase/functions/_shared/domain/task.ts` (`TaskDraft` gains optional `planned_date`, `planned_part`, `place_need`)
- Modify: `src/lib/demo/demoStore.ts` (`createDemoTask` applies them)

- [ ] **Step 1: Write the pgTAP cases.** **Step 2:** `npm run db:test` → FAIL (or noted as not runnable). **Step 3:** write the migration. **Step 4:** `npm run db:test && npm run typecheck` → PASS. **Step 5: Commit** `feat(db): create_task takes the planned day`

### Task 4: Returning unfinished tasks and bringing parked ones back

**Files:**
- Create: `src/hooks/useDayStart.ts`
- Create: `src/lib/dayStartCopy.ts`
- Test: `src/lib/__tests__/dayStart.test.ts` for a pure `planDayStart(tasks, todayKey, lastRunDayKey): { unplan: string[]; unpark: string[]; shouldRun: boolean }` in `src/lib/dayStart.ts`

**Interfaces:**
- Produces: `useDayStart(): { returnedCount: number; dismiss(): void }` — on mount and when the app returns to the foreground on a new local day, applies `UNPLAN_PATCH` to `selectUnfinishedPlanned` and `UNPARK_PATCH` to `selectSomedayDue` with one `updateMany`, remembers the day in AsyncStorage key `pacetasks.dayStart.v1` (so it runs once per day, Review Focus 2), and exposes how many went back.

- [ ] **Step 1: Write failing tests** for `planDayStart`: runs once per day; returns both id lists; does nothing when `lastRunDayKey === todayKey`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** `dayStart.ts` and the hook. **Step 4: Run** `npm test` → PASS. **Step 5: Commit** `feat: unfinished tasks go back to To do each morning`

### Task 5: App shell — three tabs, header, windows

**Files:**
- Modify: `App.tsx` (tabs Today / Plan / To do; remove the Pace, DeskFocus and Settings routes; a `Linking` listener maps `DESKFOCUS_LINK_PREFIX + DESKFOCUS_SETTINGS_PATH` to `openSettings("calendars")`, including the initial URL)
- Create: `src/hooks/useWindows.tsx` — `WindowsProvider` and `useWindows(): { openSettings(section?: SettingsSection): void; openProfile(): void }`, rendering `SettingsWindow` and `ProfileWindow`; `type SettingsSection = "general" | "calendars"`
- Create: `src/components/AppHeader.tsx` (left: `ProfileButton`; right: a gear `TouchableOpacity` with `accessibilityLabel` from copy "Settings"; optional title)
- Create: `src/components/ProfileButton.tsx` (36 pt circle: photo, else initials from the profile's first and last name, else a plain circle; `accessibilityLabel` "Profile")
- Create: `src/lib/windowCopy.ts`

- [ ] **Step 1: Build the shell** with the three tabs showing their screens (To do and Plan screens arrive in Tasks 8–9; until then each shows its header and an empty list).
- [ ] **Step 2: Run** `npm run typecheck && npm test` → PASS.
- [ ] **Step 3: Commit** `feat: three tabs with profile and settings buttons`

### Task 6: Settings window

**Files:**
- Create: `src/components/SettingsWindow.tsx` (full-screen `Modal`, `presentationStyle="pageSheet"`, a close button, scrolls to the Calendars and widget section when opened with `"calendars"`)
- Modify: `src/screens/SettingsScreen.tsx` → becomes `src/components/settings/GeneralSettings.tsx` without the account, Pro and data cards
- Modify: `src/screens/DeskfocusScreen.tsx` → becomes `src/components/settings/CalendarsWidgetSettings.tsx`
- Modify: `src/lib/appearance.ts` (+ storage) — new pref `showCalendarOnToday: boolean`, default `true`, with a switch in General settings

- [ ] **Step 1: Move the content**, keeping every hook call and behavior (language rebuild still lands in Settings: open the Settings window after a language change).
- [ ] **Step 2: Run** `npm run typecheck && npm test` → PASS.
- [ ] **Step 3: Commit** `feat: settings open in their own window`

### Task 7: Profile window and photo

**Files:**
- Run: `npx expo install expo-image-picker expo-file-system`; add the `expo-image-picker` plugin to `app.json` with `photosPermission`: "PaceTasks uses your photo only as your profile picture on this iPhone."
- Create: `src/lib/profilePhoto.ts` — `pickProfilePhoto(): Promise<string | null>` (square crop, quality 0.7, copied to `FileSystem.documentDirectory + "profile.jpg"`; on web the picked URI is kept in memory only), `loadProfilePhoto(): Promise<string | null>`, `clearProfilePhoto(): Promise<void>`; AsyncStorage key `pacetasks.profilePhoto.v1`
- Create: `src/hooks/useProfilePhoto.ts`
- Create: `src/components/ProfileWindow.tsx` (photo with "Change photo" and "Remove photo", name, then `AccountCard`, Pro card, "Your pace" = today's `StatsScreen` content moved to `src/components/profile/PaceSection.tsx`, then `DataCard`)
- Modify: the delete-data path in `useAccount` calls `clearProfilePhoto()` (Review Focus 5)
- Delete: `src/screens/StatsScreen.tsx` once its content lives in `PaceSection`
- Create: `src/lib/profileCopy.ts`

- [ ] **Step 1: Write failing tests** in `src/lib/__tests__/profilePhoto.test.ts` with AsyncStorage and file-system mocks: `clearProfilePhoto` removes the stored path; `loadProfilePhoto` returns null when the file is gone.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npm run typecheck && npm test` → PASS.
- [ ] **Step 5: Commit** `feat: profile window with photo, account, Pro and pace`

### Task 8: To do tab

**Files:**
- Create: `src/screens/TodoScreen.tsx`, `src/lib/todoCopy.ts`
- Create: `src/components/TodoRow.tsx` (title, minutes, deadline label from `dueLabel.ts`, "Home only" tag when `place_need === "home"`; a **Today** pill → `planPatch(todayKey, partForTiming(task.timing))`; a menu: **Pick a day** (`DayPicker` → `planPatch(day, null)`), **Needs home** on/off (`{ place_need }`), **Someday**, **Someday until…** (`parkUntilPatch`), **Delete** (through `confirmDestructive`))
- Modify: `src/components/SomedaySheet.tsx` → `src/components/SomedaySection.tsx`, a collapsed section at the bottom of To do showing "back on 12 Jan" when `someday_until` is set
- Modify: `src/components/AddTaskSheet.tsx` — prop `target: "today" | "todo"`; from Today a new task without a day gets `planned_date = todayKey` through the draft (Task 3); from To do it gets none (Review Focus 3)
- The add bar and Brain Dump microphone appear on To do as on Today.

- [ ] **Step 1: Write failing tests** in `src/lib/__tests__/todoCopy.test.ts` for the group headings and the "back on" label in three languages, and for any pure helper the row uses.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npm run typecheck && npm test` → PASS.
- [ ] **Step 5: Commit** `feat: To do tab with Someday`

### Task 9: Today simplified and Plan list

**Files:**
- Modify: `src/screens/TaskListScreen.tsx` → `src/screens/TodayScreen.tsx`: `AppHeader`; the `useDayStart` line ("3 tasks from yesterday went back to To do" with **Plan them**, which switches to the To do tab); tasks in Morning / Afternoon / Evening / Any time sections from `selectTodayByPart`; when `showCalendarOnToday`, calendar events in the section of their start hour (`partForHour`), all-day ones at the top; one **What now?** button opening `PickNextTaskSheet`; the add bar and Brain Dump
- Remove from Today and delete if unused elsewhere: `TodayHero` (its line becomes `TodayLine`, one short sentence from `heroCopy.ts`), `WeekStrip` + `weekStrip.ts`, `DaySwipeArea` + `useDaySwipe` + `daySwipe.ts`, `TodayFilterBar`, the calendars switch, the Upcoming link and `UpcomingSheet`, `RolloverCard` + `useRollover` (keep `@domain/rollover`, Weekly Reset uses its destinations)
- Create: `src/screens/PlanScreen.tsx` — the next 14 days, today first, each with its tasks (`isPendingToday` for today; for later days, `planned_date ?? due_date` equals the day); tapping a task opens **Move**: `DayPicker` → `planPatch(day, null)`, or **Back to To do** → `UNPLAN_PATCH` (for a fixed-day task, `reschedulePatch` instead); `src/lib/planCopy.ts`. Week and month views come in part 3.

- [ ] **Step 1: Write failing tests** for any pure helper added (`selectPlanDays(tasks, todayKey, count): { dateKey: string; tasks: Task[] }[]` in `src/lib/planDays.ts`: 14 entries, a planned task on its planned day, a fixed-day task on its day, a deadline-only task on none).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npm run typecheck && npm test` → PASS.
- [ ] **Step 5: Commit** `feat: simpler Today and a 14-day Plan list`

### Task 10: Journey, docs and pull request

**Files:**
- Modify: `e2e/todayJourney.mjs` — steps: Today opens; open To do, add "Buy dog food"; tap **Today** on it; back on Today it shows under Any time; finish it; open Plan, move a task to tomorrow; open Profile (shows "Your pace"), close; open Settings, switch to dark mode, close; Brain Dump in English, Italian and Turkish; "What now?" → "Decide for me"
- Modify: `README.md` ("What the app does": Today, Plan, To do, Profile, Settings) and `.cursor/rules/pacetasks.mdc` (App structure, Today layout, removed components)

- [ ] **Step 1: Update the journey and docs.**
- [ ] **Step 2: Run** `npx playwright install chromium` (first time) and `npm run verify`. Expected: PASS, with the film in `e2e/output/today-journey.webm`.
- [ ] **Step 3: Run** `cd supabase/functions && deno task test && deno task check`. Expected: PASS.
- [ ] **Step 4: Commit** `test(e2e): journey through the new tabs` and `docs: new navigation`
- [ ] **Step 5: Push and open a pull request** "Plan my week, part 2: new navigation, To do, profile and settings", based on part 1's branch if part 1 is not merged yet. Body: what changed, screenshots from `e2e/output/shots/`, the commands run and results, what was not run (Swift build, pgTAP without Docker), and that a new TestFlight build is needed for the photo picker. Do not merge.
