import { msg, tn } from "../i18n";

// UI copy for the line Today shows after a new day's start returned unfinished
// planned tasks to To do. Rules live in src/lib/dayStart.ts.

// "3 tasks from yesterday went back to To do".
export function dayStartLine(count: number): string {
  return tn(count, "1 task from yesterday went back to To do", "{0} tasks from yesterday went back to To do");
}

export const DAY_START_PLAN_LABEL = msg("Plan them");
