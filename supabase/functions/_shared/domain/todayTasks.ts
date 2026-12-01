import { addDays, startOfWeek } from "./dates.ts";
import { partForTask } from "./dayParts.ts";
import { DAY_PARTS } from "./task.ts";
import type { DayPart, Task, TaskTiming } from "./task.ts";

// Every pending task is in exactly one of three places: Today (planned for today
// or a past day, or a fixed day that has come), To do (not planned and with no
// fixed day: undated or only a deadline), or a later day. The app, Siri, the
// iPhone widget and the Mac app all follow these rules, so a task is never out of sight.

// Pending tasks read in this fixed order within a part of the day (before work,
// then anytime, then after work), so the older timing preference still orders a list.
export const TIMING_ORDER: TaskTiming[] = ["before_work", "anytime", "after_work"];

export interface TodayTasks {
  pending: Task[];
  done: Task[];
}

type DayFields = Pick<Task, "status" | "due_date" | "due_kind" | "planned_date">;

// A fixed day is one the user set ("on", or an older task with no kind): the
// task can only be done that day. A deadline ("by") is not a fixed day.
function fixedDay(task: Pick<Task, "due_date" | "due_kind">): string | null {
  return task.due_date !== null && task.due_kind !== "by" ? task.due_date : null;
}

// The day a pending task counts for, or null while it waits in To do: the
// planned day wins over the fixed day, because the plan is the newer decision.
export function taskDay(task: Pick<Task, "due_date" | "due_kind" | "planned_date">): string | null {
  return task.planned_date ?? fixedDay(task);
}

// A pending task belongs to Today when its day (planned, else fixed) is today or
// already past. A deadline task with no planned day waits in To do instead.
export function isPendingToday(task: DayFields, todayKey: string): boolean {
  if (task.status !== "pending") return false;
  const day = taskDay(task);
  return day !== null && day <= todayKey;
}

// A pending task waits in To do while it has no planned day and no fixed day:
// undated tasks and deadline-only tasks, until the user plans them.
export function isInTodo(task: DayFields, todayKey: string): boolean {
  return task.status === "pending" && taskDay(task) === null;
}

// A pending task planned or set for a later day: exactly the pending tasks that
// are neither on Today nor in To do, so every pending task is in one list.
export function isUpcoming(task: DayFields, todayKey: string): boolean {
  return task.status === "pending" && !isPendingToday(task, todayKey) && !isInTodo(task, todayKey);
}

// A quick win is a short task with no fixed start time (fixed-time tasks are Focus sessions).
// Shared so the Today list and "Decide for me" agree on what counts.
export function isQuickWin(task: Pick<Task, "estimated_minutes" | "scheduled_time">, quickWinMinutes: number): boolean {
  return !task.scheduled_time && task.estimated_minutes <= quickWinMinutes;
}

function byTiming(a: Task, b: Task): number {
  return TIMING_ORDER.indexOf(a.timing) - TIMING_ORDER.indexOf(b.timing);
}

// Today's tasks the way the Today screen shows them: one list per part of the day,
// the tasks with no part under "any time", and what was finished.
export interface TodayByPart {
  parts: Record<DayPart, Task[]>;
  anytime: Task[];
  done: Task[];
}

// Splits Today's pending tasks by part of the day (planned part, else the part of
// a fixed start time, else the timing preference), so the screen only renders them.
export function selectTodayByPart(tasks: Task[], todayKey: string): TodayByPart {
  const parts: Record<DayPart, Task[]> = { morning: [], afternoon: [], evening: [] };
  const anytime: Task[] = [];
  for (const task of tasks.filter((t) => isPendingToday(t, todayKey)).sort(byTiming)) {
    const part = partForTask(task);
    if (part) parts[part].push(task);
    else anytime.push(task);
  }
  const done = tasks.filter((task) => task.status === "done");
  return { parts, anytime, done };
}

// Today's tasks as one ordered list (morning, afternoon, evening, then any time)
// plus the done ones. Shared so the app, the widget feed and Siri never disagree.
export function selectTodayTasks(tasks: Task[], todayKey: string): TodayTasks {
  const { parts, anytime, done } = selectTodayByPart(tasks, todayKey);
  return { pending: [...DAY_PARTS.flatMap((part) => parts[part]), ...anytime], done };
}

// To do's three groups: deadlines this week, later deadlines, and tasks with no deadline.
export interface TodoGroups {
  thisWeek: Task[];
  later: Task[];
  noDeadline: Task[];
}

// Groups To do by deadline first, so what must happen this week (Monday to Sunday,
// overdue included) is on top; undated tasks follow, the newest first.
export function selectTodoTasks(tasks: Task[], todayKey: string): TodoGroups {
  const sunday = addDays(startOfWeek(todayKey), 6);
  const todo = tasks.filter((task) => isInTodo(task, todayKey));
  const deadlines = todo
    .filter((task) => task.due_date !== null)
    .sort((a, b) => (a.due_date as string).localeCompare(b.due_date as string));
  return {
    thisWeek: deadlines.filter((task) => (task.due_date as string) <= sunday),
    later: deadlines.filter((task) => (task.due_date as string) > sunday),
    noDeadline: todo.filter((task) => task.due_date === null).sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

// Planned tasks left unfinished on an earlier day. They go back to To do when a
// new day starts, instead of piling up on Today.
export function selectUnfinishedPlanned(tasks: Task[], todayKey: string): Task[] {
  return tasks.filter((task) => task.status === "pending" && task.planned_date !== null && task.planned_date < todayKey);
}

// Parked tasks whose "bring back on" day has come, so they return to To do that day.
export function selectSomedayDue(tasks: Task[], todayKey: string): Task[] {
  return tasks.filter((task) => task.status === "someday" && task.someday_until !== null && task.someday_until <= todayKey);
}

// Parked "someday" tasks, in the list's own order (newest first). They never
// appear on Today; the Someday section of To do is the only place they show.
export function selectSomedayTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status === "someday");
}

// One later day and the tasks set for it.
export interface UpcomingDay {
  dateKey: string; // "YYYY-MM-DD"
  tasks: Task[];
}

// The tasks waiting for a later day, nearest day first and in timing order within
// a day, so a list of coming days reads in the order they arrive.
export function selectUpcomingTasks(tasks: Task[], todayKey: string): Task[] {
  return tasks
    .filter((task) => isUpcoming(task, todayKey))
    .sort((a, b) => (taskDay(a) as string).localeCompare(taskDay(b) as string) || byTiming(a, b));
}

// Groups upcoming tasks (already ordered by selectUpcomingTasks) under their day.
export function groupUpcomingByDay(upcoming: Task[]): UpcomingDay[] {
  const days: UpcomingDay[] = [];
  for (const task of upcoming) {
    const dateKey = taskDay(task) as string;
    const last = days[days.length - 1];
    if (last?.dateKey === dateKey) last.tasks.push(task);
    else days.push({ dateKey, tasks: [task] });
  }
  return days;
}
