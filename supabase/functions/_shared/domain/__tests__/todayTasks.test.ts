import {
  groupUpcomingByDay,
  isInTodo,
  isPendingToday,
  isQuickWin,
  isUpcoming,
  selectSomedayDue,
  selectSomedayTasks,
  selectTodayByPart,
  selectTodayTasks,
  selectTodoTasks,
  selectUnfinishedPlanned,
  selectUpcomingTasks,
} from "../todayTasks";
import { makeTask } from "../testing/makeTask";

const TODAY = "2026-09-28";

describe("isQuickWin", () => {
  it("counts short tasks up to the limit, and never a fixed-time Focus task", () => {
    expect(isQuickWin(makeTask({ estimated_minutes: 5, scheduled_time: null }), 5)).toBe(true);
    expect(isQuickWin(makeTask({ estimated_minutes: 6, scheduled_time: null }), 5)).toBe(false);
    expect(isQuickWin(makeTask({ estimated_minutes: 2, scheduled_time: "09:00" }), 5)).toBe(false);
  });
});

describe("isPendingToday", () => {
  it("includes tasks planned for today or a past day, and fixed days that are today or overdue", () => {
    expect(isPendingToday(makeTask({ planned_date: TODAY }), TODAY)).toBe(true);
    expect(isPendingToday(makeTask({ planned_date: "2026-09-27" }), TODAY)).toBe(true);
    expect(isPendingToday(makeTask({ due_date: TODAY, due_kind: "on" }), TODAY)).toBe(true);
    expect(isPendingToday(makeTask({ due_date: "2026-09-20" }), TODAY)).toBe(true);
  });

  it("a deadline task waits in To do, not Today", () => {
    expect(isPendingToday(makeTask({ due_date: "2026-10-04", due_kind: "by" }), TODAY)).toBe(false);
    expect(isPendingToday(makeTask({ due_date: TODAY, due_kind: "by" }), TODAY)).toBe(false);
    expect(isInTodo(makeTask({ due_date: "2026-10-04", due_kind: "by" }), TODAY)).toBe(true);
  });

  it("leaves undated tasks in To do until they are planned", () => {
    expect(isPendingToday(makeTask({ due_date: null }), TODAY)).toBe(false);
    expect(isInTodo(makeTask({ due_date: null }), TODAY)).toBe(true);
  });

  it("follows the planned day over the fixed day", () => {
    expect(isPendingToday(makeTask({ due_date: "2026-09-20", due_kind: "on", planned_date: "2026-09-30" }), TODAY)).toBe(false);
    expect(isPendingToday(makeTask({ due_date: "2026-10-04", due_kind: "by", planned_date: TODAY }), TODAY)).toBe(true);
  });

  it("hides tasks set for an exact later day, and completed and parked tasks", () => {
    expect(isPendingToday(makeTask({ due_date: "2026-09-29" }), TODAY)).toBe(false);
    expect(isPendingToday(makeTask({ due_date: "2026-09-29", due_kind: "on" }), TODAY)).toBe(false);
    expect(isPendingToday(makeTask({ planned_date: TODAY, status: "done" }), TODAY)).toBe(false);
    expect(isPendingToday(makeTask({ planned_date: TODAY, status: "someday" }), TODAY)).toBe(false);
  });
});

describe("Today, To do and later days", () => {
  const cases: [string, Partial<Parameters<typeof makeTask>[0]>][] = [
    ["no date", {}],
    ["on, past", { due_date: "2026-09-20", due_kind: "on" }],
    ["on, today", { due_date: TODAY, due_kind: "on" }],
    ["on, future", { due_date: "2026-10-02", due_kind: "on" }],
    ["by, past", { due_date: "2026-09-20", due_kind: "by" }],
    ["by, today", { due_date: TODAY, due_kind: "by" }],
    ["by, future", { due_date: "2026-10-02", due_kind: "by" }],
    ["null kind with a date", { due_date: "2026-10-02", due_kind: null }],
    ["planned past", { planned_date: "2026-09-27" }],
    ["planned today", { planned_date: TODAY }],
    ["planned future", { planned_date: "2026-09-30" }],
    ["planned past with a fixed day", { planned_date: "2026-09-27", due_date: "2026-10-02", due_kind: "on" }],
    ["planned today with a fixed day", { planned_date: TODAY, due_date: "2026-10-02", due_kind: "on" }],
    ["planned future with a fixed day", { planned_date: "2026-09-30", due_date: "2026-09-20", due_kind: "on" }],
  ];

  it.each(cases)("every pending task is in exactly one list (%s)", (_name, overrides) => {
    const task = makeTask(overrides);
    const lists = [isPendingToday(task, TODAY), isInTodo(task, TODAY), isUpcoming(task, TODAY)];
    expect(lists.filter(Boolean)).toHaveLength(1);
  });

  it("puts no done or parked task in any list", () => {
    for (const status of ["done", "someday"] as const) {
      const task = makeTask({ status });
      expect([isPendingToday(task, TODAY), isInTodo(task, TODAY), isUpcoming(task, TODAY)]).toEqual([false, false, false]);
    }
  });
});

describe("selectTodayByPart", () => {
  it("groups today's tasks by part of the day, with the rest under any time", () => {
    const tasks = [
      makeTask({ id: "evening", planned_date: TODAY, planned_part: "evening" }),
      makeTask({ id: "timed", due_date: TODAY, due_kind: "on", scheduled_time: "07:30" }),
      makeTask({ id: "before-work", planned_date: TODAY, timing: "before_work" }),
      makeTask({ id: "anytime", planned_date: TODAY }),
      makeTask({ id: "todo" }),
      makeTask({ id: "done", status: "done" }),
    ];

    const { parts, anytime, done } = selectTodayByPart(tasks, TODAY);

    expect(parts.morning.map((t) => t.id)).toEqual(["before-work", "timed"]);
    expect(parts.afternoon).toEqual([]);
    expect(parts.evening.map((t) => t.id)).toEqual(["evening"]);
    expect(anytime.map((t) => t.id)).toEqual(["anytime"]);
    expect(done.map((t) => t.id)).toEqual(["done"]);
  });
});

describe("selectTodayTasks", () => {
  it("orders pending morning, afternoon, evening, then any time, and keeps done tasks separate", () => {
    const tasks = [
      makeTask({ id: "after", planned_date: TODAY, timing: "after_work" }),
      makeTask({ id: "tomorrow", due_date: "2026-09-29" }),
      makeTask({ id: "done", status: "done" }),
      makeTask({ id: "anytime", planned_date: TODAY, timing: "anytime" }),
      makeTask({ id: "afternoon", planned_date: TODAY, planned_part: "afternoon" }),
      makeTask({ id: "before", planned_date: TODAY, timing: "before_work" }),
    ];

    const { pending, done } = selectTodayTasks(tasks, TODAY);

    expect(pending.map((t) => t.id)).toEqual(["before", "afternoon", "after", "anytime"]);
    expect(done.map((t) => t.id)).toEqual(["done"]);
  });
});

describe("selectTodoTasks", () => {
  // 2026-09-28 is a Monday, so this week ends on Sunday 2026-10-04.
  const tasks = [
    makeTask({ id: "sunday", due_date: "2026-10-04", due_kind: "by" }),
    makeTask({ id: "overdue", due_date: "2026-09-25", due_kind: "by" }),
    makeTask({ id: "next-week", due_date: "2026-10-05", due_kind: "by" }),
    makeTask({ id: "old", created_at: "2026-09-20T08:00:00.000Z" }),
    makeTask({ id: "new", created_at: "2026-09-27T08:00:00.000Z" }),
    makeTask({ id: "planned", planned_date: TODAY }),
    makeTask({ id: "fixed", due_date: "2026-10-01", due_kind: "on" }),
    makeTask({ id: "parked", status: "someday" }),
  ];

  it("puts a deadline on this Sunday in thisWeek, sorted by deadline", () => {
    expect(selectTodoTasks(tasks, TODAY).thisWeek.map((t) => t.id)).toEqual(["overdue", "sunday"]);
  });

  it("puts later deadlines in later and undated tasks newest first", () => {
    const groups = selectTodoTasks(tasks, TODAY);
    expect(groups.later.map((t) => t.id)).toEqual(["next-week"]);
    expect(groups.noDeadline.map((t) => t.id)).toEqual(["new", "old"]);
  });
});

describe("selectUnfinishedPlanned", () => {
  it("finds yesterday's planned task only", () => {
    const tasks = [
      makeTask({ id: "yesterday", planned_date: "2026-09-27" }),
      makeTask({ id: "today", planned_date: TODAY }),
      makeTask({ id: "done", planned_date: "2026-09-27", status: "done" }),
      makeTask({ id: "fixed", due_date: "2026-09-27", due_kind: "on" }),
    ];
    expect(selectUnfinishedPlanned(tasks, TODAY).map((t) => t.id)).toEqual(["yesterday"]);
  });
});

describe("selectSomedayDue", () => {
  it("finds parked tasks whose bring-back day has come", () => {
    const tasks = [
      makeTask({ id: "due", status: "someday", someday_until: TODAY }),
      makeTask({ id: "late", status: "someday", someday_until: "2026-09-01" }),
      makeTask({ id: "later", status: "someday", someday_until: "2026-10-01" }),
      makeTask({ id: "forever", status: "someday" }),
      makeTask({ id: "pending", someday_until: TODAY }),
    ];
    expect(selectSomedayDue(tasks, TODAY).map((t) => t.id)).toEqual(["due", "late"]);
  });
});

describe("selectSomedayTasks", () => {
  it("returns only parked tasks", () => {
    const tasks = [makeTask({ id: "parked", status: "someday" }), makeTask({ id: "pending" }), makeTask({ id: "done", status: "done" })];

    expect(selectSomedayTasks(tasks).map((t) => t.id)).toEqual(["parked"]);
  });
});

describe("selectUpcomingTasks", () => {
  const tasks = [
    makeTask({ id: "thu-after", due_date: "2026-10-01", due_kind: "on", timing: "after_work" }),
    makeTask({ id: "tomorrow", due_date: "2026-09-29" }),
    makeTask({ id: "thu-before", due_date: "2026-10-01", due_kind: "on", timing: "before_work" }),
    makeTask({ id: "today", due_date: TODAY, due_kind: "on" }),
    makeTask({ id: "overdue", due_date: "2026-09-20", due_kind: "on" }),
    makeTask({ id: "undated" }),
    makeTask({ id: "deadline", due_date: "2026-10-04", due_kind: "by" }),
    makeTask({ id: "planned-fri", planned_date: "2026-10-02" }),
    makeTask({ id: "done-later", due_date: "2026-10-01", due_kind: "on", status: "done" }),
    makeTask({ id: "parked", status: "someday" }),
  ];

  it("keeps only pending tasks set or planned for a later day, nearest day first", () => {
    expect(selectUpcomingTasks(tasks, TODAY).map((t) => t.id)).toEqual(["tomorrow", "thu-before", "thu-after", "planned-fri"]);
  });

  it("moves a task out of Upcoming once its day comes", () => {
    expect(selectUpcomingTasks(tasks, "2026-10-02").map((t) => t.id)).toEqual([]);
  });

  it("groups the tasks under their day", () => {
    expect(
      groupUpcomingByDay(selectUpcomingTasks(tasks, TODAY)).map((day) => [day.dateKey, day.tasks.map((t) => t.id)])
    ).toEqual([
      ["2026-09-29", ["tomorrow"]],
      ["2026-10-01", ["thu-before", "thu-after"]],
      ["2026-10-02", ["planned-fri"]],
    ]);
    expect(groupUpcomingByDay([])).toEqual([]);
  });
});
