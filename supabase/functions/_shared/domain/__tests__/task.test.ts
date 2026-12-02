import { DAY_PARTS, PLACE_NEEDS } from "../task";
import { makeTask } from "../testing/makeTask";

describe("task model: Plan my week fields", () => {
  it("starts a task unplanned, doable anywhere and without a return date", () => {
    const task = makeTask();
    expect(task.planned_date).toBeNull();
    expect(task.planned_part).toBeNull();
    expect(task.place_need).toBe("anywhere");
    expect(task.someday_until).toBeNull();
  });

  it("lists the parts of the day in the order a day runs", () => {
    expect(DAY_PARTS).toEqual(["morning", "afternoon", "evening"]);
  });

  it("lists where a task can be done", () => {
    expect(PLACE_NEEDS).toEqual(["home", "anywhere"]);
  });
});
