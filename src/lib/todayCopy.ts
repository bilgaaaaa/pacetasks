import type { DayPart } from "@domain/task";
import { getLocale, localized, msg, t } from "../i18n";

// UI copy for the Today header and its sections. Counts come from the real
// pending list, so every number shown is computed, never typed in.

// Hours at which the greeting changes. The night (before 5) stays "Good evening":
// someone still up at 1 am is ending their day, not starting it.
const MORNING_START_HOUR = 5;
const AFTERNOON_START_HOUR = 12;
const EVENING_START_HOUR = 18;

// The greeting above Today, from the phone's local hour (0-23).
export function greetingForHour(hour: number): string {
  if (hour >= MORNING_START_HOUR && hour < AFTERNOON_START_HOUR) return t("Good morning");
  if (hour >= AFTERNOON_START_HOUR && hour < EVENING_START_HOUR) return t("Good afternoon");
  return t("Good evening");
}

// A day key as a local date at noon, so formatting it never slips into the day before or after.
function localNoon(dayKey: string): Date {
  return new Date(`${dayKey}T12:00:00`);
}

// The small label over the title: "SUNDAY · OCTOBER 4".
export function dayEyebrow(dayKey: string): string {
  const date = localNoon(dayKey);
  const day = date.toLocaleDateString(getLocale(), { weekday: "long" });
  const month = date.toLocaleDateString(getLocale(), { month: "long", day: "numeric" });
  return `${day} · ${month}`.toUpperCase();
}

// The secondary totals line: "13 tasks · about 343 min".
export function totalsLine(count: number, totalMinutes: number): string {
  if (count === 0) return t("Nothing left for today");
  const tasks = count === 1 ? t("1 task") : t("{0} tasks", count);
  return t("{0} · about {1} min", tasks, totalMinutes);
}

// Today's sections: the three parts of the day, then the tasks with no part.
export const PART_TITLES: Record<DayPart | "anytime", string> = localized({
  morning: msg("Morning"),
  afternoon: msg("Afternoon"),
  evening: msg("Evening"),
  anytime: msg("Any time"),
});

// The one button that opens the chooser for "Decide for me" and "Fit my time".
export const WHAT_NOW_LABEL = msg("What now?");

// Shown in place of the list when nothing is on Today.
export const TODAY_EMPTY = msg("Nothing on Today yet. Add a task below, or put one on today from To do.");
