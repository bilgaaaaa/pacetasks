import { addDays } from "@domain/dates";
import { isPendingToday, selectTodayTasks, taskDay } from "@domain/todayTasks";
import { Task } from "./types";

// One day of the Plan list and the pending tasks on it.
export interface PlanDay {
  dateKey: string;
  tasks: Task[];
}

// The coming days for the Plan list, today first. Today holds exactly Today's
// list (overdue fixed days included); a later day holds the tasks planned or
// set for it, so a deadline-only task (which waits in To do) is on none.
export function selectPlanDays(tasks: Task[], todayKey: string, count: number): PlanDay[] {
  const today = selectTodayTasks(tasks, todayKey).pending;
  const later = tasks.filter((task) => task.status === "pending" && !isPendingToday(task, todayKey));
  return Array.from({ length: count }, (_, offset) => {
    const dateKey = addDays(todayKey, offset);
    return { dateKey, tasks: offset === 0 ? today : later.filter((task) => taskDay(task) === dateKey) };
  });
}
