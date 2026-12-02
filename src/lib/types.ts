// Shared types kept in one place so every screen uses the exact same shape.
// Task types live in the shared domain so Edge Functions use the same model.

export type {
  DayPart,
  DueKind,
  EnergyLevel,
  PlaceNeed,
  Task,
  TaskDraft,
  TaskPriority,
  TaskSource,
  TaskStatus,
  TaskTiming,
} from "@domain/task";

export type { TaskChange, TaskPatch } from "@domain/taskPatch";

export interface UserSettings {
  user_id: string;
  work_start_hour: number;
  work_end_hour: number;
  reminder_enabled: boolean; // the daily check-in, sent only when tasks are still open
  reminder_time: string; // "HH:MM", 24h — when the daily check-in arrives
  task_reminder_enabled: boolean; // a reminder shortly before a task with a fixed start time
  timer_chime_enabled: boolean; // a gentle buzz when a Focus session or range timer ends (see src/lib/haptics.ts)
  haptics_enabled: boolean; // haptic tap when a task is completed
  pomodoro_work_minutes: number; // Focus session length
  pomodoro_break_minutes: number; // break length between Focus sessions
  brain_dump_auto_create: boolean; // create high-confidence Brain Dump tasks without review
  // Plan my week. Raw JSON as stored: the domain parsers (parsePlaces, parseDuties,
  // parseUsualWeek) own validation, so a malformed value never reaches the planner.
  places: unknown; // the user's away places; Home is implicit
  duties: unknown; // things that take time out of a day, with their minutes
  usual_week: unknown | null; // work days and hours per weekday; null = from work_start_hour / work_end_hour
  week_plan_day: number; // weekday of the "Plan your week" prompt, 0 = Sunday … 6 = Saturday
  updated_at: string;
}
