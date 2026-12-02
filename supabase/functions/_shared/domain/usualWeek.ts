import { weekdayIndex } from "./dates.ts";
import { DAY_PART_HOURS } from "./dayParts.ts";
import type { DayPart } from "./task.ts";

// The user's usual week: which weekdays they work and from when to when. It
// replaces the single work start and end hour, because many weeks are not the
// same five days. Stored as JSON in user_settings.usual_week and read through
// parseUsualWeek, so a bad value never reaches the planner.

// One weekday. The hours are kept on a day off too, so switching it back on
// restores them.
export interface UsualWeekDay {
  workDay: boolean;
  startHour: number; // 0–23
  endHour: number; // 0–23, after startHour
}

// Always seven days, indexed like weekdayIndex in dates.ts: 0 = Sunday … 6 = Saturday.
export type UsualWeek = UsualWeekDay[];

const DAYS_IN_WEEK = 7;
const SUNDAY = 0;
const SATURDAY = 6;
const MINUTES_PER_HOUR = 60;

// The week a user has before they set one up: Monday to Friday at their current
// work hours, so the planner behaves like the old single work schedule.
export function defaultUsualWeek(workStartHour: number, workEndHour: number): UsualWeek {
  return Array.from({ length: DAYS_IN_WEEK }, (_, day) => ({
    workDay: day !== SUNDAY && day !== SATURDAY,
    startHour: workStartHour,
    endHour: workEndHour,
  }));
}

function isHour(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 23;
}

function parseDay(value: unknown): UsualWeekDay | null {
  if (typeof value !== "object" || value === null) return null;
  const { workDay, startHour, endHour } = value as Record<string, unknown>;
  if (typeof workDay !== "boolean" || !isHour(startHour) || !isHour(endHour) || endHour <= startHour) return null;
  return { workDay, startHour, endHour };
}

// Reads the stored JSON as a week, or returns `fallback` whole when any day is
// wrong: half a week is worse than the user's work hours.
export function parseUsualWeek(value: unknown, fallback: UsualWeek): UsualWeek {
  if (!Array.isArray(value) || value.length !== DAYS_IN_WEEK) return fallback;
  const days = value.map(parseDay);
  if (days.some((day) => day === null)) return fallback;
  return days as UsualWeek;
}

// Minutes of work inside one part of a date, so the planner never puts a task
// where the user is at work.
export function workMinutesInPart(week: UsualWeek, dateKey: string, part: DayPart): number {
  const day = week[weekdayIndex(dateKey)];
  if (!day || !day.workDay) return 0;
  const start = Math.max(day.startHour, DAY_PART_HOURS[part].start);
  const end = Math.min(day.endHour, DAY_PART_HOURS[part].end);
  return Math.max(0, end - start) * MINUTES_PER_HOUR;
}
