import type { TodoGroups } from "@domain/todayTasks";
import { formatDayMonth, formatDueLabel } from "./dueLabel";
import { localized, msg, t, tn } from "../i18n";

// UI copy for the To do tab: everything not yet on a day, grouped by deadline,
// and the Someday section. Which task goes where is decided in @domain/todayTasks.

export const TODO_GROUP_TITLES: Record<keyof TodoGroups, string> = localized({
  thisWeek: msg("This week"),
  later: msg("Later|deadlines after this week"),
  noDeadline: msg("No deadline"),
});

export const TODO_EMPTY = msg("Nothing waiting. Add what needs doing, and put it on a day when you're ready.");
export const TODO_TODAY_PILL = msg("Today");
export const HOME_ONLY_TAG = msg("Home only");
export const TODO_MENU_LABEL = msg("More for {0}");
export const PICK_A_DAY_LABEL = msg("Pick a day");
export const NEEDS_HOME_LABEL = msg("Needs home");
export const CAN_BE_ANYWHERE_LABEL = msg("Can be done anywhere");
export const SOMEDAY_LABEL = msg("Someday");
export const SOMEDAY_UNTIL_LABEL = msg("Someday until…");
export const BRING_BACK_ON_LABEL = msg("Bring it back on");
export const BRING_BACK_LABEL = msg("Bring back");

// The deadline beside a task in To do ("by Fri", "Overdue"); null for a task without one.
export function todoDeadlineLabel(dueDate: string | null, todayKey: string): string | null {
  return dueDate ? formatDueLabel(dueDate, "by", todayKey) : null;
}

// The collapsed Someday heading: "Someday · 3".
export function somedayHeading(count: number): string {
  return t("Someday · {0}", count);
}

// When a parked task returns to To do by itself: "back on 12 Jan".
export function somedayBackLabel(dateKey: string): string {
  return t("back on {0}", formatDayMonth(dateKey));
}

// "1 task" / "4 tasks" beside a group's heading.
export function todoGroupCount(count: number): string {
  return tn(count, "1 task", "{0} tasks");
}
