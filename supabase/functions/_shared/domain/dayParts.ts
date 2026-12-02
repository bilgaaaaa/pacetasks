import { isValidTimeOfDay } from "./dates.ts";
import { DAY_PARTS } from "./task.ts";
import type { DayPart, Task, TaskTiming } from "./task.ts";

// Parts of the day: the week plan places tasks by day and part (morning,
// afternoon, evening), never at exact times. Pure and shared, so the planner,
// Today's grouping and the widget agree on which hours belong to which part.

// Hours each part covers, end exclusive. The night (23–6) belongs to no part,
// so nothing is ever planned for it.
export const DAY_PART_HOURS: Record<DayPart, { start: number; end: number }> = {
  morning: { start: 6, end: 12 },
  afternoon: { start: 12, end: 18 },
  evening: { start: 18, end: 23 },
};

const MINUTES_PER_HOUR = 60;

// How long a part is, so capacity is counted in the same minutes as task estimates.
export function partMinutes(part: DayPart): number {
  const { start, end } = DAY_PART_HOURS[part];
  return (end - start) * MINUTES_PER_HOUR;
}

// The part an hour (0–23) falls in, or null at night; lets a clock time or
// "now" be placed in the same buckets as the plan.
export function partForHour(hour: number): DayPart | null {
  return DAY_PARTS.find((part) => hour >= DAY_PART_HOURS[part].start && hour < DAY_PART_HOURS[part].end) ?? null;
}

// Reads the older before/after-work preference as a part, so tasks from Brain
// Dump and Siri (which still set `timing`) keep their wish in the week plan.
export function partForTiming(timing: TaskTiming): DayPart | null {
  if (timing === "before_work") return "morning";
  if (timing === "after_work") return "evening";
  return null;
}

// Where a task sits in its day: the plan's part wins, then the part of its fixed
// start time, then its timing preference. Null means "any time that day".
export function partForTask(task: Pick<Task, "planned_part" | "scheduled_time" | "timing">): DayPart | null {
  if (task.planned_part) return task.planned_part;
  if (task.scheduled_time && isValidTimeOfDay(task.scheduled_time)) {
    const part = partForHour(Number(task.scheduled_time.slice(0, 2)));
    if (part) return part;
  }
  return partForTiming(task.timing);
}

// A stretch of one day the user is busy (a calendar event), "HH:MM" to "HH:MM".
// All-day events are left out by the caller, since they don't take the user's time.
export interface BusyBlock {
  start: string;
  end: string;
}

function minuteOfDay(time: string): number {
  return Number(time.slice(0, 2)) * MINUTES_PER_HOUR + Number(time.slice(3, 5));
}

// Minutes of a busy block that fall inside a part, so a 17:00–19:30 meeting only
// takes its evening share out of the evening. An unreadable or backwards block counts 0.
export function overlapMinutes(block: BusyBlock, part: DayPart): number {
  if (!isValidTimeOfDay(block.start) || !isValidTimeOfDay(block.end)) return 0;
  const partStart = DAY_PART_HOURS[part].start * MINUTES_PER_HOUR;
  const partEnd = DAY_PART_HOURS[part].end * MINUTES_PER_HOUR;
  const start = Math.max(minuteOfDay(block.start), partStart);
  const end = Math.min(minuteOfDay(block.end), partEnd);
  return Math.max(0, end - start);
}
