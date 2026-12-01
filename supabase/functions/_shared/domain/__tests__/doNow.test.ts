import { fitsNow, selectDoNowTasks, selectOneThingQueue } from "../doNow";
import type { DoNowContext } from "../doNow";
import { makeTask as baseTask } from "../testing/makeTask";
import { taskDay } from "../todayTasks";

const TODAY = "2026-09-28";

// A task the user put on Today: undated and deadline tasks are planned for today,
// the way they used to show there; a task with a fixed day keeps that day.
function makeTask(overrides: Parameters<typeof baseTask>[0] = {}) {
  const task = baseTask(overrides);
  return taskDay(task) === null && !("planned_date" in overrides) ? { ...task, planned_date: TODAY } : task;
}

function makeContext(overrides: Partial<DoNowContext> = {}): DoNowContext {
  return { todayKey: TODAY, availableMinutes: 15, energy: "medium", currentTiming: "anytime", ...overrides };
}

describe("fitsNow", () => {
  it("accepts a pending task that fits the time and energy", () => {
    expect(fitsNow(makeTask({ estimated_minutes: 15, energy_level: "medium" }), makeContext())).toBe(true);
  });

  it("rejects tasks that are too long or need more energy than the user has", () => {
    expect(fitsNow(makeTask({ estimated_minutes: 16 }), makeContext())).toBe(false);
    expect(fitsNow(makeTask({ energy_level: "high" }), makeContext())).toBe(false);
    expect(fitsNow(makeTask({ energy_level: "medium" }), makeContext({ energy: "low" }))).toBe(false);
  });

  it("leaves out a task whose time window is closed, once the time of day is known", () => {
    const evening = makeTask({ window_start: "20:00" });
    const morning = makeTask({ window_end: "12:00" });
    expect(fitsNow(evening, makeContext({ timeOfDay: "15:00" }))).toBe(false);
    expect(fitsNow(evening, makeContext({ timeOfDay: "20:00" }))).toBe(true);
    expect(fitsNow(morning, makeContext({ timeOfDay: "12:00" }))).toBe(false);
    expect(fitsNow(evening, makeContext())).toBe(true);
  });

  it("never hides a task whose energy is unknown", () => {
    expect(fitsNow(makeTask({ energy_level: null }), makeContext({ energy: "low" }))).toBe(true);
  });

  it("rejects tasks that are not on today's list or have a fixed start time", () => {
    expect(fitsNow(makeTask({ status: "done" }), makeContext())).toBe(false);
    expect(fitsNow(makeTask({ status: "someday" }), makeContext())).toBe(false);
    expect(fitsNow(makeTask({ due_date: "2026-09-29" }), makeContext())).toBe(false);
    expect(fitsNow(makeTask({ scheduled_time: "20:00" }), makeContext())).toBe(false);
  });
});

describe("selectDoNowTasks", () => {
  it("fills the available time in rank order and lists what else would fit", () => {
    const tasks = [
      makeTask({ id: "call", estimated_minutes: 10, due_date: TODAY }),
      makeTask({ id: "reply", estimated_minutes: 5 }),
      makeTask({ id: "order", estimated_minutes: 8 }),
    ];

    const { plan, planMinutes, alternatives } = selectDoNowTasks(tasks, makeContext());

    expect(plan.map((t) => t.id)).toEqual(["call", "reply"]);
    expect(planMinutes).toBe(15);
    expect(alternatives.map((t) => t.id)).toEqual(["order"]);
  });

  it("puts overdue before due today before undated", () => {
    const tasks = [
      makeTask({ id: "undated", estimated_minutes: 1 }),
      makeTask({ id: "today", estimated_minutes: 1, due_date: TODAY }),
      makeTask({ id: "overdue", estimated_minutes: 1, due_date: "2026-09-20" }),
    ];

    expect(selectDoNowTasks(tasks, makeContext()).plan.map((t) => t.id)).toEqual(["overdue", "today", "undated"]);
  });

  it("ranks a deadline that is still ahead below priority, nearest first", () => {
    const tasks = [
      makeTask({ id: "undated", estimated_minutes: 1 }),
      makeTask({ id: "by-later", estimated_minutes: 1, due_date: "2026-10-19", due_kind: "by" }),
      makeTask({ id: "by-sooner", estimated_minutes: 1, due_date: "2026-10-04", due_kind: "by" }),
      makeTask({ id: "undated-high", estimated_minutes: 1, priority: "high" }),
      makeTask({ id: "today-low", estimated_minutes: 1, priority: "low", due_date: TODAY }),
    ];

    expect(selectDoNowTasks(tasks, makeContext()).plan.map((t) => t.id)).toEqual([
      "today-low",
      "undated-high",
      "by-sooner",
      "by-later",
      "undated",
    ]);
  });

  it("ranks by priority, with no priority counting as medium", () => {
    const tasks = [
      makeTask({ id: "low", estimated_minutes: 1, priority: "low" }),
      makeTask({ id: "none", estimated_minutes: 1, created_at: "2026-09-28T08:00:00.000Z" }),
      makeTask({ id: "medium", estimated_minutes: 1, priority: "medium", created_at: "2026-09-28T09:00:00.000Z" }),
      makeTask({ id: "high", estimated_minutes: 1, priority: "high" }),
    ];

    expect(selectDoNowTasks(tasks, makeContext()).plan.map((t) => t.id)).toEqual(["high", "none", "medium", "low"]);
  });

  it("prefers tasks that suit this part of the day and firm tasks over maybe ones", () => {
    const tasks = [
      makeTask({ id: "maybe", estimated_minutes: 1, flexible: true }),
      makeTask({ id: "after-work", estimated_minutes: 1, timing: "after_work" }),
      makeTask({ id: "before-work", estimated_minutes: 1, timing: "before_work" }),
    ];

    const context = makeContext({ currentTiming: "before_work" });

    expect(selectDoNowTasks(tasks, context).plan.map((t) => t.id)).toEqual(["before-work", "maybe", "after-work"]);
  });

  it("uses high energy on demanding tasks and low energy on easy ones", () => {
    const tasks = [
      makeTask({ id: "easy", estimated_minutes: 5, energy_level: "low" }),
      makeTask({ id: "deep", estimated_minutes: 5, energy_level: "high" }),
      makeTask({ id: "unknown", estimated_minutes: 5, energy_level: null }),
    ];

    expect(selectDoNowTasks(tasks, makeContext({ energy: "high" })).plan.map((t) => t.id)).toEqual([
      "deep",
      "unknown",
      "easy",
    ]);
    expect(selectDoNowTasks(tasks, makeContext({ energy: "low" })).plan.map((t) => t.id)).toEqual(["easy", "unknown"]);
  });

  it("prefers the longer task when everything else is equal, so the time is well used", () => {
    const tasks = [
      makeTask({ id: "short", estimated_minutes: 5 }),
      makeTask({ id: "long", estimated_minutes: 50 }),
    ];

    const { plan, planMinutes } = selectDoNowTasks(tasks, makeContext({ availableMinutes: 60 }));

    expect(plan.map((t) => t.id)).toEqual(["long", "short"]);
    expect(planMinutes).toBe(55);
  });

  it("returns an empty selection when nothing fits", () => {
    const selection = selectDoNowTasks([makeTask({ estimated_minutes: 30 })], makeContext({ availableMinutes: 5 }));

    expect(selection).toEqual({ plan: [], planMinutes: 0, alternatives: [] });
  });
});

describe("selectOneThingQueue", () => {
  const rankContext = { todayKey: TODAY, energy: "low", currentTiming: "anytime" } as const;

  it("ranks every task that can be started today, whatever its length or energy", () => {
    const tasks = [
      makeTask({ id: "long-deep", estimated_minutes: 120, energy_level: "high" }),
      makeTask({ id: "due", estimated_minutes: 10, due_date: TODAY }),
      makeTask({ id: "fixed", scheduled_time: "20:00" }),
      makeTask({ id: "tomorrow", due_date: "2026-09-29" }),
      makeTask({ id: "done", status: "done" }),
    ];

    expect(selectOneThingQueue(tasks, rankContext, new Set()).map((t) => t.id)).toEqual(["due", "long-deep"]);
  });

  it("opens with the shortest task when everything else is equal, so starting is easy", () => {
    const tasks = [
      makeTask({ id: "long", estimated_minutes: 45 }),
      makeTask({ id: "short", estimated_minutes: 5 }),
    ];

    expect(selectOneThingQueue(tasks, rankContext, new Set()).map((t) => t.id)).toEqual(["short", "long"]);
  });

  it("puts an undated high-priority task ahead of a deadline weeks away", () => {
    const tasks = [
      makeTask({ id: "by-far", due_date: "2026-10-19", due_kind: "by" }),
      makeTask({ id: "high", priority: "high" }),
      makeTask({ id: "overdue", priority: "low", due_date: "2026-09-20" }),
    ];

    expect(selectOneThingQueue(tasks, rankContext, new Set()).map((t) => t.id)).toEqual(["overdue", "high", "by-far"]);
  });

  it("leaves out tasks the user skipped", () => {
    const tasks = [makeTask({ id: "a", due_date: TODAY }), makeTask({ id: "b" })];

    expect(selectOneThingQueue(tasks, rankContext, new Set(["a"])).map((t) => t.id)).toEqual(["b"]);
    expect(selectOneThingQueue(tasks, rankContext, new Set(["a", "b"]))).toEqual([]);
  });
});
