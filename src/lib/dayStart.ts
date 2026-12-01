import { selectSomedayDue, selectUnfinishedPlanned } from "@domain/todayTasks";
import { Task } from "./types";

// What the first open of a new day changes: the ids of planned tasks left
// unfinished on an earlier day (back to To do) and of parked tasks whose "bring
// back on" day has come. `shouldRun` is false once it already ran that day.
export interface DayStartPlan {
  unplan: string[];
  unpark: string[];
  shouldRun: boolean;
}

// Decides the day's start once per local day, so opening the app twice or a
// Realtime echo of the update never returns the same tasks twice.
export function planDayStart(tasks: Task[], todayKey: string, lastRunDayKey: string | null): DayStartPlan {
  if (lastRunDayKey === todayKey) return { unplan: [], unpark: [], shouldRun: false };
  return {
    unplan: selectUnfinishedPlanned(tasks, todayKey).map((task) => task.id),
    unpark: selectSomedayDue(tasks, todayKey).map((task) => task.id),
    shouldRun: true,
  };
}
