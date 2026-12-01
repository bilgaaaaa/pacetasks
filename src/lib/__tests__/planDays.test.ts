import { makeTask } from "@domain/testing/makeTask";
import { selectPlanDays } from "../planDays";

const TODAY = "2026-12-01";

describe("selectPlanDays", () => {
  const tasks = [
    makeTask({ id: "planned-thu", planned_date: "2026-12-03" }),
    makeTask({ id: "fixed-fri", due_date: "2026-12-04", due_kind: "on" }),
    makeTask({ id: "deadline", due_date: "2026-12-04", due_kind: "by" }),
    makeTask({ id: "today", planned_date: TODAY }),
    makeTask({ id: "overdue", due_date: "2026-11-28", due_kind: "on" }),
    makeTask({ id: "far", planned_date: "2026-12-20" }),
    makeTask({ id: "done-thu", planned_date: "2026-12-03", status: "done" }),
  ];

  it("lists 14 days from today", () => {
    const days = selectPlanDays(tasks, TODAY, 14);
    expect(days).toHaveLength(14);
    expect(days[0].dateKey).toBe(TODAY);
    expect(days[13].dateKey).toBe("2026-12-14");
  });

  it("puts a planned task on its planned day and a fixed-day task on its day", () => {
    const days = selectPlanDays(tasks, TODAY, 14);
    expect(days[2].tasks.map((t) => t.id)).toEqual(["planned-thu"]);
    expect(days[3].tasks.map((t) => t.id)).toEqual(["fixed-fri"]);
  });

  it("shows today's list on today, overdue included, and a deadline-only task on no day", () => {
    const days = selectPlanDays(tasks, TODAY, 14);
    expect(days[0].tasks.map((t) => t.id).sort()).toEqual(["overdue", "today"]);
    expect(days.flatMap((day) => day.tasks).some((t) => t.id === "deadline")).toBe(false);
  });
});
