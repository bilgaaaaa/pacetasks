import type { RepeatRule } from "./repeat.ts";

// PaceTasks task model shared by the app and Edge Functions. Must stay in sync
// with the tasks table and its check constraints in supabase/migrations.

export const TASK_TIMINGS = ["before_work", "after_work", "anytime"] as const;
export const TASK_STATUSES = ["pending", "someday", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const ENERGY_LEVELS = ["low", "medium", "high"] as const;
export const DUE_KINDS = ["on", "by"] as const;
export const TASK_SOURCES = ["app", "brain_dump", "siri", "shortcut"] as const;
// The parts of a day the week plan puts tasks in, in the order a day runs; hours in dayParts.ts.
export const DAY_PARTS = ["morning", "afternoon", "evening"] as const;
// Where a task can be done: "home" needs the user at home, so the plan skips away days.
export const PLACE_NEEDS = ["home", "anywhere"] as const;

export type TaskTiming = (typeof TASK_TIMINGS)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number]; // "someday" = parked, hidden from daily lists
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type EnergyLevel = (typeof ENERGY_LEVELS)[number];
export type DueKind = (typeof DUE_KINDS)[number]; // "on" = that day, "by" = deadline
export type TaskSource = (typeof TASK_SOURCES)[number];
// A part of the day the plan can put a task in; mirrors tasks.planned_part.
export type DayPart = (typeof DAY_PARTS)[number];
// Where a task can be done; mirrors tasks.place_need.
export type PlaceNeed = (typeof PLACE_NEEDS)[number];
export type { RepeatRule } from "./repeat.ts";

// Same limits the database enforces, so callers can validate before a round trip.
export const TASK_LIMITS = {
  titleMaxLength: 200,
  notesMaxLength: 2000,
  minEstimatedMinutes: 1,
  maxEstimatedMinutes: 480,
  maxTags: 20,
  defaultEstimatedMinutes: 5,
  maxReminderMinutesBefore: 1440,
} as const;

// Any typed number of minutes, brought inside the limits the database enforces.
export function clampEstimatedMinutes(minutes: number): number {
  return Math.min(TASK_LIMITS.maxEstimatedMinutes, Math.max(TASK_LIMITS.minEstimatedMinutes, Math.round(minutes)));
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  estimated_minutes: number;
  actual_minutes: number | null;
  timing: TaskTiming;
  category: string | null; // Category id from src/lib/categories.ts, or null for "No category"
  scheduled_time: string | null; // "HH:MM", 24h — a fixed start time enables a Focus session
  window_start: string | null; // "HH:MM" — do it after this time; never together with scheduled_time
  window_end: string | null; // "HH:MM" — be done by this time; never together with scheduled_time
  reminder_minutes_before: number | null; // notify this many minutes before scheduled_time or window_start; null = no reminder
  status: TaskStatus;
  created_at: string;
  completed_at: string | null;
  due_date: string | null; // "YYYY-MM-DD" in the user's local calendar; null = no date
  due_kind: DueKind | null;
  notes: string | null;
  priority: TaskPriority | null;
  energy_level: EnergyLevel | null;
  flexible: boolean; // "maybe" tasks that planning may freely move or skip
  tags: string[];
  source: TaskSource;
  source_language: string | null; // BCP-47 language the task was written in, e.g. "it"
  ai_confidence: number | null; // 0–1, only set for AI-interpreted tasks
  postponed_count: number; // times the due date moved later; kept by a database trigger, never written by callers
  repeat_rule: RepeatRule | null; // null = does not repeat; completing a repeating task adds the next occurrence
  repeat_anchor: string | null; // "YYYY-MM-DD" the repeat counts from (weekday, day of the month); set with the rule
  repeat_source_id: string | null; // the completed occurrence this one was made from; set by complete_task only
  planned_date: string | null; // "YYYY-MM-DD" the week plan (or the user) put it on; null = in To do. Separate from due_date
  planned_part: DayPart | null; // part of planned_date; null = any time that day. Never set without planned_date
  place_need: PlaceNeed; // "home" = can only be done at home; the plan keeps it off away days
  someday_until: string | null; // "YYYY-MM-DD" a parked task comes back on; null = stays parked
}

// Input for public.create_task — the one creation path for app, Brain Dump and Siri.
// Omitted fields get database defaults; user_id always comes from the session.
export interface TaskDraft {
  title: string;
  estimated_minutes?: number;
  timing?: TaskTiming;
  category?: string | null;
  scheduled_time?: string | null;
  window_start?: string | null;
  window_end?: string | null;
  reminder_minutes_before?: number | null; // needs scheduled_time or window_start
  due_date?: string | null;
  due_kind?: DueKind | null;
  notes?: string | null;
  priority?: TaskPriority | null;
  energy_level?: EnergyLevel | null;
  flexible?: boolean;
  tags?: string[];
  source?: TaskSource;
  source_language?: string | null;
  ai_confidence?: number | null;
  repeat_rule?: RepeatRule | null; // anchored on due_date (else today) by create_task
  planned_date?: string | null; // a task added from Today is planned for today
  planned_part?: DayPart | null; // needs planned_date
  place_need?: PlaceNeed;
}
