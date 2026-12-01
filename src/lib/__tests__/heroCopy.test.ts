import { makeTask } from "@domain/testing/makeTask";
import { heroStart, todayLine, TodayLineState } from "../heroCopy";

const TODAY = "2026-09-28";

const base: TodayLineState = {
  count: 5,
  streakDays: 0,
  doneToday: false,
  allDone: false,
  start: "other",
};

describe("heroStart", () => {
  it("names an overdue first pick before anything else", () => {
    expect(heroStart(makeTask({ due_date: "2026-09-20", estimated_minutes: 2 }), TODAY, 5)).toBe("overdue");
  });

  it("calls a short first pick a quick win, also when it is due today", () => {
    expect(heroStart(makeTask({ estimated_minutes: 5 }), TODAY, 5)).toBe("quick_win");
    expect(heroStart(makeTask({ estimated_minutes: 5, due_date: TODAY }), TODAY, 5)).toBe("quick_win");
  });

  it("promises nothing special for a longer pick or when nothing can be started", () => {
    expect(heroStart(makeTask({ estimated_minutes: 45, due_date: TODAY }), TODAY, 5)).toBe("other");
    expect(heroStart(null, TODAY, 5)).toBe("other");
  });
});

describe("todayLine", () => {
  it("celebrates a finished day and invites a first task on an empty one", () => {
    expect(todayLine({ ...base, count: 0, allDone: true })).toBe("You did it.");
    expect(todayLine({ ...base, count: 0 })).toBe("A clean slate.");
  });

  it("leads with a streak that today's first task would keep alive", () => {
    expect(todayLine({ ...base, streakDays: 3, start: "quick_win" })).toBe("3 days in a row.");
  });

  it("drops the streak line once a task is done today", () => {
    expect(todayLine({ ...base, streakDays: 4, doneToday: true })).toBe("One step at a time.");
  });

  it("follows the first pick: waiting, quick or longer", () => {
    expect(todayLine({ ...base, start: "overdue" })).toBe("Pick up where you left off.");
    expect(todayLine({ ...base, start: "quick_win" })).toBe("Start small, win big.");
    expect(todayLine(base)).toBe("One step at a time.");
  });
});
