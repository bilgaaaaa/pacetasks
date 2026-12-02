import type { DayPart, Task } from "./task.ts";
import { reminderAnchor } from "./taskTime.ts";

// What the edit sheet can change on a task. One list, so the app, the patch
// type and the tests agree on what "editing a task" means.
export const EDITABLE_TASK_FIELDS = [
  "title",
  "estimated_minutes",
  "timing",
  "category",
  "energy_level",
  "scheduled_time",
  "window_start",
  "window_end",
  "reminder_minutes_before",
  "due_date",
  "due_kind",
  "notes",
  "repeat_rule",
] as const;

// A task as it should be after an edit: every editable field, changed or not.
export type TaskEdit = Pick<Task, (typeof EDITABLE_TASK_FIELDS)[number]>;

// The fields a task can change after it exists, other than being completed.
// Every caller (app, rollover, Weekly Reset, Siri, the week plan) moves, parks and edits tasks through these.
export type TaskPatch = Partial<
  Pick<Task, "status" | "repeat_anchor" | "planned_date" | "planned_part" | "place_need" | "someday_until"> & TaskEdit
>;

// One task's change, for applying several at once (rollover, Weekly Reset).
export interface TaskChange {
  taskId: string;
  patch: TaskPatch;
}

// Parks a task as "someday". Its date and its place in the plan are dropped, so
// bringing it back later never makes it instantly overdue or puts it on a past day.
export const PARK_PATCH: TaskPatch = {
  status: "someday",
  due_date: null,
  due_kind: null,
  planned_date: null,
  planned_part: null,
};

// Parks a task until a day it should come back on, for Someday's "bring back on".
export function parkUntilPatch(dateKey: string): TaskPatch {
  return { ...PARK_PATCH, someday_until: dateKey };
}

// Brings a parked task back: pending and undated, with its return date cleared
// so it isn't brought back a second time.
export const UNPARK_PATCH: TaskPatch = { status: "pending", someday_until: null };

// Puts a task on a day (and optionally a part of it) in the week plan. The
// task's own due date and kind are left alone: those are the user's constraints.
export function planPatch(dateKey: string, part: DayPart | null): TaskPatch {
  return { planned_date: dateKey, planned_part: part };
}

// Takes a task off the plan, back to To do.
export const UNPLAN_PATCH: TaskPatch = { planned_date: null, planned_part: null };

// Only what an edit really changed, so an untouched task is never written. Keeps
// the database's rules: no reminder without a start time or window start, no due kind without a day,
// and a repeat counted from the day picked in the sheet (moving it to Tuesday makes it repeat on Tuesdays).
export function editPatch(task: Task, edit: TaskEdit): TaskPatch {
  const wanted: TaskEdit = {
    ...edit,
    notes: edit.notes?.trim() || null,
    reminder_minutes_before: reminderAnchor(edit) ? edit.reminder_minutes_before : null,
    due_kind: edit.due_date ? edit.due_kind ?? "on" : null,
  };
  const patch: Record<string, unknown> = {};
  for (const field of EDITABLE_TASK_FIELDS) {
    if (task[field] !== wanted[field]) patch[field] = wanted[field];
  }
  const anchor = wanted.repeat_rule ? wanted.due_date ?? task.repeat_anchor : null;
  if (anchor !== task.repeat_anchor) patch.repeat_anchor = anchor;
  return patch as TaskPatch;
}

// Moves a task to another day, keeping whether its date is a day ("on") or a deadline ("by").
export function reschedulePatch(task: Task, dueDate: string): TaskPatch {
  return { due_date: dueDate, due_kind: task.due_kind ?? "on" };
}
