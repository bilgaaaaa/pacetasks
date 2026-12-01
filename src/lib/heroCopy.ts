import { isQuickWin } from "@domain/todayTasks";
import { Task } from "./types";
import { t } from "../i18n";

// The encouraging line above Today's list. Picked from the real state of the
// day so it never promises something that isn't there.

// What "Decide for me" would open with, so Today's line and One Thing mode tell the same story.
export type HeroStart = "overdue" | "quick_win" | "other";

export interface TodayLineState {
  count: number; // pending tasks left today
  streakDays: number; // consecutive days with a task done, ending today or yesterday
  doneToday: boolean; // at least one task finished today
  allDone: boolean;
  start: HeroStart;
}

// Classifies One Thing mode's first pick (null when nothing can be started right now).
export function heroStart(
  firstPick: Pick<Task, "due_date" | "estimated_minutes" | "scheduled_time"> | null,
  todayKey: string,
  quickWinMinutes: number
): HeroStart {
  if (!firstPick) return "other";
  if (firstPick.due_date !== null && firstPick.due_date < todayKey) return "overdue";
  return isQuickWin(firstPick, quickWinMinutes) ? "quick_win" : "other";
}

// The one short line above Today's list. A streak leads only while today could
// still break it; after that the line follows the first pick.
export function todayLine({ count, streakDays, doneToday, allDone, start }: TodayLineState): string {
  if (count === 0) return allDone ? t("You did it.") : t("A clean slate.");
  if (streakDays >= 2 && !doneToday) return t("{0} days in a row.", streakDays);
  switch (start) {
    case "overdue":
      return t("Pick up where you left off.");
    case "quick_win":
      return t("Start small, win big.");
    case "other":
      return t("One step at a time.");
  }
}
