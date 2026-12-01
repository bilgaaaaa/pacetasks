import { EMPTY_PACE_MODEL, buildPaceModel } from "@domain/pace";
import { makeTask as baseTask } from "@domain/testing/makeTask";
import { taskDay } from "@domain/todayTasks";
import { completionsToApply, parseWidgetCompletions, WIDGET_TASK_LIMIT, widgetPaceTasks } from "../deskfocusWidget";

const TODAY = "2026-11-05";

// A task the user put on Today: undated and deadline tasks are planned for today,
// the way they used to show there; a task with a fixed day keeps that day.
function makeTask(overrides: Parameters<typeof baseTask>[0] = {}) {
  const task = baseTask(overrides);
  return taskDay(task) === null && !("planned_date" in overrides) ? { ...task, planned_date: TODAY } : task;
}

describe("widgetPaceTasks", () => {
  it("gives the widget each task's length at the learned pace", () => {
    const runs = [1, 2].map((day) =>
      makeTask({
        id: `run-${day}`,
        title: "Gym",
        status: "done",
        estimated_minutes: 45,
        actual_minutes: 70,
        created_at: `2026-11-0${day}T08:00:00.000Z`,
        completed_at: `2026-11-0${day}T09:00:00.000Z`,
      })
    );
    const gym = makeTask({ id: "gym", title: "Gym", estimated_minutes: 45 });
    const [sent] = widgetPaceTasks([...runs, gym], TODAY, buildPaceModel([...runs, gym]));
    expect(sent).toMatchObject({ id: "gym", estimatedMinutes: 70 });
  });

  it("sends today's open tasks in the Today list's order (morning, afternoon, evening, any time), with only the fields the widget reads", () => {
    const tasks = [
      makeTask({ id: "after", title: "Gym", timing: "after_work", estimated_minutes: 45 }),
      makeTask({ id: "before", title: "Walk Bruno", timing: "before_work", scheduled_time: "07:30" }),
      makeTask({ id: "anytime", title: "Call the bank", timing: "anytime", due_date: TODAY, due_kind: "on" }),
    ];
    expect(widgetPaceTasks(tasks, TODAY, EMPTY_PACE_MODEL)).toEqual([
      { id: "before", title: "Walk Bruno", estimatedMinutes: 5, scheduledTime: "07:30", dueDate: null, dueKind: null, plannedDate: TODAY },
      { id: "after", title: "Gym", estimatedMinutes: 45, scheduledTime: null, dueDate: null, dueKind: null, plannedDate: TODAY },
      { id: "anytime", title: "Call the bank", estimatedMinutes: 5, scheduledTime: null, dueDate: TODAY, dueKind: "on", plannedDate: null },
    ]);
  });

  it("adds tomorrow's tasks after today's, with their date, so the widget is right after midnight", () => {
    const tasks = [
      makeTask({ id: "tomorrow", timing: "before_work", due_date: "2026-11-06", due_kind: "on" }),
      makeTask({ id: "today", timing: "after_work" }),
    ];
    expect(widgetPaceTasks(tasks, TODAY, EMPTY_PACE_MODEL).map((task) => [task.id, task.dueDate])).toEqual([
      ["today", null],
      ["tomorrow", "2026-11-06"],
    ]);
  });

  it("leaves out done, parked and later tasks", () => {
    const tasks = [
      makeTask({ id: "done", status: "done" }),
      makeTask({ id: "someday", status: "someday" }),
      makeTask({ id: "later", due_date: "2026-11-09", due_kind: "on" }),
      makeTask({ id: "open" }),
    ];
    expect(widgetPaceTasks(tasks, TODAY, EMPTY_PACE_MODEL).map((task) => task.id)).toEqual(["open"]);
  });

  it("keeps the list short", () => {
    const tasks = Array.from({ length: WIDGET_TASK_LIMIT + 5 }, (_, i) => makeTask({ id: `task-${i}` }));
    expect(widgetPaceTasks(tasks, TODAY, EMPTY_PACE_MODEL)).toHaveLength(WIDGET_TASK_LIMIT);
  });
});

describe("parseWidgetCompletions", () => {
  it("reads each check-off with the minutes focused in a DeskFocus session", () => {
    expect(parseWidgetCompletions('[{"id":"a","minutes":23},{"id":"b","minutes":null}]')).toEqual([
      { id: "a", minutes: 23 },
      { id: "b", minutes: null },
    ]);
  });

  it("still reads the bare ids older builds wrote", () => {
    expect(parseWidgetCompletions('["a","b"]')).toEqual([
      { id: "a", minutes: null },
      { id: "b", minutes: null },
    ]);
  });

  it("treats missing or unreadable values as none", () => {
    expect(parseWidgetCompletions(null)).toEqual([]);
    expect(parseWidgetCompletions("")).toEqual([]);
    expect(parseWidgetCompletions("not json")).toEqual([]);
    expect(parseWidgetCompletions('{"a":1}')).toEqual([]);
    expect(parseWidgetCompletions('["a",2,null,{"minutes":5}]')).toEqual([{ id: "a", minutes: null }]);
    expect(parseWidgetCompletions('[{"id":"a","minutes":-3},{"id":"b","minutes":"12"}]')).toEqual([
      { id: "a", minutes: null },
      { id: "b", minutes: null },
    ]);
  });
});

describe("completionsToApply", () => {
  it("completes only tasks still open in PaceTasks, once each", () => {
    const tasks = [
      makeTask({ id: "open" }),
      makeTask({ id: "done", status: "done" }),
      makeTask({ id: "parked", status: "someday" }),
    ];
    const completions = ["open", "open", "done", "parked", "deleted"].map((id) => ({ id, minutes: 10 }));
    expect(completionsToApply(completions, tasks)).toEqual([{ id: "open", minutes: 10 }]);
  });
});
