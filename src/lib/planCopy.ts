import { daysBetween } from "@domain/dates";
import { formatDayLabel } from "./dueLabel";
import { msg, t } from "../i18n";

// UI copy for the Plan tab's list of coming days and its Move sheet. Which tasks
// are on which day is decided in src/lib/planDays.ts.

export const PLAN_SUBTITLE = msg("The next two weeks. Tap a task to move it.");
export const PLAN_DAY_EMPTY = msg("Nothing planned");
export const MOVE_TITLE = msg("Move to another day");
export const BACK_TO_TODO_LABEL = msg("Back to To do");

// A day's heading: "Today · Tue 1 Dec", "Tomorrow · Wed 2 Dec", then just "Fri 4 Dec".
export function planDayHeading(dateKey: string, todayKey: string): string {
  const day = formatDayLabel(dateKey);
  const offset = daysBetween(todayKey, dateKey);
  if (offset === 0) return t("Today · {0}", day);
  if (offset === 1) return t("Tomorrow · {0}", day);
  return day;
}
