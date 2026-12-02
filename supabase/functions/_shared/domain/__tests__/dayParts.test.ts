import { DAY_PART_HOURS, overlapMinutes, partForHour, partForTask, partForTiming, partMinutes } from "../dayParts";
import { makeTask } from "../testing/makeTask";

describe("dayParts", () => {
  it("uses the agreed hours for each part", () => {
    expect(DAY_PART_HOURS).toEqual({
      morning: { start: 6, end: 12 },
      afternoon: { start: 12, end: 18 },
      evening: { start: 18, end: 23 },
    });
  });

  it("measures a part in minutes", () => {
    expect(partMinutes("evening")).toBe(300);
    expect(partMinutes("morning")).toBe(360);
  });

  it("puts an hour in its part, and the night in none", () => {
    expect(partForHour(5)).toBeNull();
    expect(partForHour(6)).toBe("morning");
    expect(partForHour(12)).toBe("afternoon");
    expect(partForHour(22)).toBe("evening");
    expect(partForHour(23)).toBeNull();
  });

  it("reads a timing preference as a part", () => {
    expect(partForTiming("before_work")).toBe("morning");
    expect(partForTiming("after_work")).toBe("evening");
    expect(partForTiming("anytime")).toBeNull();
  });

  it("finds a task's part from its start time", () => {
    expect(partForTask(makeTask({ scheduled_time: "07:30" }))).toBe("morning");
  });

  it("prefers the planned part over the start time and the timing", () => {
    expect(partForTask(makeTask({ planned_part: "afternoon", scheduled_time: "20:00" }))).toBe("afternoon");
  });

  it("falls back to the timing when there is no plan and no start time", () => {
    expect(partForTask(makeTask({ timing: "after_work" }))).toBe("evening");
    expect(partForTask(makeTask())).toBeNull();
  });

  it("counts how much of a busy block falls in a part", () => {
    expect(overlapMinutes({ start: "17:00", end: "19:30" }, "evening")).toBe(90);
    expect(overlapMinutes({ start: "17:00", end: "19:30" }, "afternoon")).toBe(60);
    expect(overlapMinutes({ start: "09:00", end: "10:00" }, "evening")).toBe(0);
  });

  it("treats a block that ends before it starts as no time at all", () => {
    expect(overlapMinutes({ start: "20:00", end: "19:00" }, "evening")).toBe(0);
  });

  it("ignores a block with an unreadable time", () => {
    expect(overlapMinutes({ start: "late", end: "21:00" }, "evening")).toBe(0);
  });
});
