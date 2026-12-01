import type { DaySetup } from "../daySetup";
import { makeTask } from "../testing/makeTask";
import type { Task } from "../task";
import { defaultUsualWeek } from "../usualWeek";
import { isPlannable, partCapacity, planWeek, WEEK_PLAN_POLICY } from "../weekPlan";
import type { WeekPlanInput } from "../weekPlan";

// Wednesday 2 December 2026 to Sunday 6 December, at 8 in the morning, working 9–18 Monday to Friday.
const DATES = ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];

function input(overrides: Partial<WeekPlanInput> = {}): WeekPlanInput {
  return {
    tasks: [],
    dates: DATES,
    todayKey: "2026-12-02",
    nowHour: 8,
    usualWeek: defaultUsualWeek(9, 18),
    setups: [],
    duties: [],
    busy: {},
    ...overrides,
  };
}

function away(date: string): DaySetup {
  return { date, placeId: "luigi", dutyIds: [], source: "user" };
}

function task(id: string, overrides: Partial<Task> = {}): Task {
  return makeTask({ id, title: id, ...overrides });
}

describe("planWeek", () => {
  it("leaves 40% of free time unplanned", () => {
    expect(WEEK_PLAN_POLICY.fillRatio).toBe(0.6);
  });

  it("places a 30-minute task on the first evening with room", () => {
    const result = planWeek(input({ tasks: [task("t1", { estimated_minutes: 30 })] }));
    expect(result.placements).toEqual([{ taskId: "t1", date: "2026-12-02", part: "evening", reason: "free_part" }]);
    expect(result.unplaced).toEqual([]);
  });

  it("respects a deadline", () => {
    const deadline = task("t1", { estimated_minutes: 60, due_date: "2026-12-03", due_kind: "by" });
    const [placement] = planWeek(input({ tasks: [deadline] })).placements;
    expect(placement.date <= "2026-12-03").toBe(true);
    expect(placement.reason).toBe("deadline");

    // With both evenings before the deadline taken, it stays unplaced rather than going late.
    const fullEvenings = { "2026-12-02": [{ start: "18:00", end: "23:00" }], "2026-12-03": [{ start: "18:00", end: "23:00" }] };
    expect(planWeek(input({ tasks: [deadline], busy: fullEvenings }))).toEqual({ placements: [], unplaced: ["t1"] });
  });

  it("keeps home tasks at home", () => {
    const home = task("t1", { estimated_minutes: 30, place_need: "home" });
    const { placements } = planWeek(input({ tasks: [home], setups: [away("2026-12-02")] }));
    expect(placements).toEqual([{ taskId: "t1", date: "2026-12-03", part: "evening", reason: "home_day" }]);
  });

  it("leaves slack", () => {
    const tasks = ["a", "b", "c", "d"].map((id) => task(id, { estimated_minutes: 60 }));
    const { placements } = planWeek(input({ tasks }));
    expect(placements.filter((p) => p.date === "2026-12-02")).toHaveLength(3);
    expect(placements.filter((p) => p.date === "2026-12-03")).toHaveLength(1);
  });

  it("subtracts duties from the evening", () => {
    const setups: DaySetup[] = [{ date: "2026-12-02", placeId: null, dutyIds: ["bruno"], source: "user" }];
    const duties = [{ id: "bruno", name: "Bruno with me", minutes: 60 }];
    expect(partCapacity(input({ setups, duties }), "2026-12-02", "evening")).toBe(120);
  });

  it("subtracts calendar busy time", () => {
    const busy = { "2026-12-02": [{ start: "18:00", end: "20:00" }] };
    expect(partCapacity(input({ busy }), "2026-12-02", "evening")).toBe(108);
  });

  it("subtracts tasks already on that day and part", () => {
    const planned = task("p", { estimated_minutes: 60, planned_date: "2026-12-02", planned_part: "evening" });
    const fixed = task("f", { estimated_minutes: 30, due_date: "2026-12-02", due_kind: "on" });
    expect(partCapacity(input({ tasks: [planned, fixed] }), "2026-12-02", "evening")).toBe(90);
  });

  it("gives a part touched by work no room", () => {
    expect(partCapacity(input(), "2026-12-03", "morning")).toBe(0);
    expect(partCapacity(input(), "2026-12-03", "afternoon")).toBe(0);
    expect(partCapacity(input(), "2026-12-05", "morning")).toBe(216);
  });

  it("skips parts already over today", () => {
    const tasks = ["a", "b"].map((id) => task(id, { estimated_minutes: 30 }));
    const { placements } = planWeek(input({ tasks, nowHour: 19 }));
    expect(placements.some((p) => p.date === "2026-12-02" && p.part !== "evening")).toBe(false);

    // On a free Saturday evening, the morning and afternoon that are over get nothing.
    const saturday = input({ tasks, dates: ["2026-12-05", "2026-12-06"], todayKey: "2026-12-05", nowHour: 19 });
    expect(partCapacity(saturday, "2026-12-05", "morning")).toBe(0);
    expect(partCapacity(saturday, "2026-12-05", "afternoon")).toBe(0);
    expect(planWeek(saturday).placements.map((p) => [p.date, p.part])).toEqual([
      ["2026-12-05", "evening"],
      ["2026-12-05", "evening"],
    ]);
    expect(partCapacity({ ...saturday, nowHour: 23 }, "2026-12-05", "evening")).toBe(0);
  });

  it("leaves a 240-minute task unplaced when no part has room", () => {
    expect(planWeek(input({ tasks: [task("big", { estimated_minutes: 240 })] }))).toEqual({
      placements: [],
      unplaced: ["big"],
    });
  });

  it("places a home task on Saturday when every evening is away", () => {
    const home = task("t1", { estimated_minutes: 30, place_need: "home" });
    const setups = ["2026-12-02", "2026-12-03", "2026-12-04"].map(away);
    // Saturday morning follows Friday night away; Saturday afternoon is at home.
    expect(planWeek(input({ tasks: [home], setups })).placements).toEqual([
      { taskId: "t1", date: "2026-12-05", part: "afternoon", reason: "home_day" },
    ]);
    // Away every day of the plan: no part at home has room, so it stays in To do.
    expect(planWeek(input({ tasks: [home], setups: DATES.map(away) }))).toEqual({ placements: [], unplaced: ["t1"] });
  });

  it("places an overdue deadline on the first date", () => {
    const overdue = task("late", { estimated_minutes: 30, due_date: "2026-11-30", due_kind: "by" });
    expect(planWeek(input({ tasks: [overdue] })).placements).toEqual([
      { taskId: "late", date: "2026-12-02", part: "evening", reason: "deadline" },
    ]);
  });

  it("ignores tasks that are done, someday, already planned, or have a fixed day", () => {
    const tasks = [
      task("done", { status: "done" }),
      task("someday", { status: "someday" }),
      task("planned", { planned_date: "2026-12-03" }),
      task("fixed", { due_date: "2026-12-04", due_kind: "on" }),
    ];
    expect(tasks.some(isPlannable)).toBe(false);
    expect(planWeek(input({ tasks }))).toEqual({ placements: [], unplaced: [] });
  });

  it("places a task in its preferred part when it has room", () => {
    const evening = task("t1", { estimated_minutes: 30, timing: "after_work" });
    expect(planWeek(input({ tasks: [evening] })).placements).toEqual([
      { taskId: "t1", date: "2026-12-02", part: "evening", reason: "preferred_part" },
    ]);
  });

  it("keeps a high-energy task out of the evening when another part has room", () => {
    const hard = task("t1", { estimated_minutes: 30, timing: "after_work", energy_level: "high" });
    expect(planWeek(input({ tasks: [hard], dates: ["2026-12-05"], todayKey: "2026-12-05" })).placements).toEqual([
      { taskId: "t1", date: "2026-12-05", part: "morning", reason: "free_part" },
    ]);
  });
});
