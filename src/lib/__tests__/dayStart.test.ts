import { makeTask } from "@domain/testing/makeTask";
import { planDayStart } from "../dayStart";

const TODAY = "2026-12-02";
const tasks = [
  makeTask({ id: "yesterday", planned_date: "2026-12-01", planned_part: "evening" }),
  makeTask({ id: "today", planned_date: TODAY }),
  makeTask({ id: "done", planned_date: "2026-12-01", status: "done" }),
  makeTask({ id: "back", status: "someday", someday_until: TODAY }),
  makeTask({ id: "parked", status: "someday", someday_until: "2026-12-20" }),
];

describe("planDayStart", () => {
  it("returns yesterday's unfinished planned tasks and brings back parked tasks whose day came", () => {
    expect(planDayStart(tasks, TODAY, "2026-12-01")).toEqual({ unplan: ["yesterday"], unpark: ["back"], shouldRun: true });
  });

  it("runs on the very first start too", () => {
    expect(planDayStart(tasks, TODAY, null).shouldRun).toBe(true);
  });

  it("does nothing once it ran today", () => {
    expect(planDayStart(tasks, TODAY, TODAY)).toEqual({ unplan: [], unpark: [], shouldRun: false });
  });
});
