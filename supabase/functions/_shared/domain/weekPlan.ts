import { DAY_PART_HOURS, overlapMinutes, partForTask, partForTiming, partMinutes } from "./dayParts.ts";
import type { BusyBlock } from "./dayParts.ts";
import { dutyMinutes, setupFor, whereForPart } from "./daySetup.ts";
import type { DaySetup } from "./daySetup.ts";
import { rankTasks, taskMinutes } from "./doNow.ts";
import type { PaceModel } from "./pace.ts";
import type { Duty } from "./places.ts";
import { DAY_PARTS } from "./task.ts";
import type { DayPart, Task } from "./task.ts";
import { workMinutesInPart } from "./usualWeek.ts";
import type { UsualWeek } from "./usualWeek.ts";

// Plan my week: proposes a day and part of the day for every task in To do,
// around work, calendar events, duties and where the user will be. Pure: the
// result is a proposal the user adjusts before anything is written.

// The plan only fills this share of the free time, so a week keeps slack: an
// overfull day is worse than an unplanned task.
export const WEEK_PLAN_POLICY = { fillRatio: 0.6 } as const;

// Why a task landed where it did; the copy file turns each into a short sentence.
export type PlanReason = "deadline" | "home_day" | "preferred_part" | "free_part";

// One proposed line of the plan.
export interface PlanPlacement {
  taskId: string;
  date: string; // "YYYY-MM-DD"
  part: DayPart;
  reason: PlanReason;
}

// Everything the planner looks at. `dates` are the days to plan, in order, from
// today on; `busy` holds each date's timed calendar events (all-day ones left out).
export interface WeekPlanInput {
  tasks: Task[];
  dates: string[];
  todayKey: string;
  nowHour: number; // 0–23 on the phone's clock, so parts of today that are over get nothing
  usualWeek: UsualWeek;
  setups: DaySetup[];
  duties: Duty[];
  busy: Record<string, BusyBlock[]>;
  paceModel?: PaceModel;
}

// The proposal, and the tasks that didn't fit and stay in To do.
export interface WeekPlanResult {
  placements: PlanPlacement[];
  unplaced: string[];
}

// Where a task already on a day sits when nothing says which part: the evening
// is when most people do their own tasks.
const DEFAULT_PART_FOR_DAY_TASKS: DayPart = "evening";

// A task the plan may place: pending, not already on a day, and not tied to one
// exact day. A deadline ("by") is fine, since it can be done any day before it.
export function isPlannable(task: Task): boolean {
  return (
    task.status === "pending" && task.planned_date === null && (task.due_date === null || task.due_kind === "by")
  );
}

// The day a pending task already occupies, if any: its planned day, else its one exact day.
function occupiedDate(task: Task): string | null {
  if (task.status !== "pending") return null;
  if (task.planned_date !== null) return task.planned_date;
  if (task.due_date !== null && task.due_kind !== "by") return task.due_date;
  return null;
}

// Minutes left for new tasks in one part of a date: free time after work,
// calendar events and (in the evening) duties, times the fill ratio, less the
// tasks already on that day and part. A part touched by work, or already over today, has none.
export function partCapacity(input: WeekPlanInput, dateKey: string, part: DayPart): number {
  if (dateKey === input.todayKey && DAY_PART_HOURS[part].end <= input.nowHour) return 0;
  if (workMinutesInPart(input.usualWeek, dateKey, part) > 0) return 0;

  const busyMinutes = (input.busy[dateKey] ?? []).reduce((total, block) => total + overlapMinutes(block, part), 0);
  const free = Math.max(0, partMinutes(part) - busyMinutes);
  const duties = part === "evening" ? dutyMinutes(setupFor(input.setups, dateKey), input.duties) : 0;
  const alreadyThere = input.tasks
    .filter((task) => occupiedDate(task) === dateKey && (partForTask(task) ?? DEFAULT_PART_FOR_DAY_TASKS) === part)
    .reduce((total, task) => total + taskMinutes(task, { paceModel: input.paceModel }), 0);

  return Math.max(0, Math.floor(free * WEEK_PLAN_POLICY.fillRatio) - duties - alreadyThere);
}

// The parts to try for a task, best first: its preferred part, then the rest of
// the day in order. A high-energy task tries the evening last.
function partOrder(task: Task): DayPart[] {
  const preferred = partForTiming(task.timing);
  const order = preferred ? [preferred, ...DAY_PARTS.filter((part) => part !== preferred)] : [...DAY_PARTS];
  if (task.energy_level !== "high") return order;
  return [...order.filter((part) => part !== "evening"), "evening"];
}

// The days a task may go on: up to its deadline, or the whole plan. A deadline
// already behind every date still gets the first one, because late beats lost.
function candidateDates(task: Task, dates: string[]): string[] {
  const lastDate = task.due_kind === "by" && task.due_date !== null ? task.due_date : dates[dates.length - 1];
  const candidates = dates.filter((date) => date <= lastDate);
  return candidates.length > 0 ? candidates : dates.slice(0, 1);
}

function reasonFor(task: Task, part: DayPart): PlanReason {
  if (task.due_kind === "by") return "deadline";
  if (task.place_need === "home") return "home_day";
  if (part === partForTiming(task.timing)) return "preferred_part";
  return "free_part";
}

function slotKey(dateKey: string, part: DayPart): string {
  return `${dateKey}|${part}`;
}

// Proposes a day and part for each plannable task, most important first and
// longest first among equals so big tasks find room. A task goes in the earliest
// part that has room, keeps its deadline and, if it needs home, is at home.
export function planWeek(input: WeekPlanInput): WeekPlanResult {
  const remaining = new Map<string, number>();
  for (const date of input.dates) {
    for (const part of DAY_PARTS) remaining.set(slotKey(date, part), partCapacity(input, date, part));
  }

  const order = rankTasks(
    input.tasks.filter(isPlannable),
    { todayKey: input.todayKey, energy: "medium", currentTiming: "anytime", paceModel: input.paceModel },
    "longest_first"
  );

  const placements: PlanPlacement[] = [];
  const unplaced: string[] = [];
  for (const task of order) {
    const minutes = taskMinutes(task, { paceModel: input.paceModel });
    const parts = partOrder(task);
    let placed: PlanPlacement | null = null;
    for (const date of candidateDates(task, input.dates)) {
      const part = parts.find(
        (candidate) =>
          (remaining.get(slotKey(date, candidate)) ?? 0) >= minutes &&
          (task.place_need !== "home" || whereForPart(input.setups, date, candidate) === "home")
      );
      if (part) {
        placed = { taskId: task.id, date, part, reason: reasonFor(task, part) };
        break;
      }
    }
    if (placed) {
      const key = slotKey(placed.date, placed.part);
      remaining.set(key, (remaining.get(key) ?? 0) - minutes);
      placements.push(placed);
    } else {
      unplaced.push(task.id);
    }
  }

  return { placements, unplaced };
}
