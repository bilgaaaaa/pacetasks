import { nextWeekendDay } from "../dates";
import { ROLLOVER_POLICY, isUnfinished, proposeRollover, rolloverPatch } from "../rollover";
import { makeTask } from "../testing/makeTask";

const TODAY = "2026-09-28"; // a Monday
const YESTERDAY = "2026-09-27";
const SATURDAY = "2026-10-03";
const SUNDAY = "2026-10-04";

describe("rollover boundary values", () => {
  it("fits 59 and 60 leftover minutes into today and sends 61 to tomorrow", () => {
    const budget = ROLLOVER_POLICY.todayBudgetMinutes;

    expect(
      proposeRollover([makeTask({ id: "under", due_date: YESTERDAY, estimated_minutes: budget - 1 })], TODAY).map(
        (p) => [p.destination, p.reason]
      )
    ).toEqual([["today", "fits_today"]]);

    expect(
      proposeRollover([makeTask({ id: "exact", due_date: YESTERDAY, estimated_minutes: budget })], TODAY).map((p) => [
        p.destination,
        p.reason,
      ])
    ).toEqual([["today", "fits_today"]]);

    expect(
      proposeRollover([makeTask({ id: "over", due_date: YESTERDAY, estimated_minutes: budget + 1 })], TODAY).map((p) => [
        p.destination,
        p.reason,
      ])
    ).toEqual([["tomorrow", "today_full"]]);
  });

  it("parks a task at three postponements and not at two", () => {
    const twice = proposeRollover(
      [makeTask({ id: "twice", due_date: YESTERDAY, postponed_count: ROLLOVER_POLICY.somedayAfterPostponements - 1 })],
      TODAY
    );
    const thrice = proposeRollover(
      [makeTask({ id: "thrice", due_date: YESTERDAY, postponed_count: ROLLOVER_POLICY.somedayAfterPostponements })],
      TODAY
    );

    expect(twice.map((p) => [p.destination, p.reason])).toEqual([["today", "fits_today"]]);
    expect(thrice.map((p) => [p.destination, p.reason])).toEqual([["someday", "postponed_often"]]);
  });

  it("rolls over a deadline that passed yesterday and leaves today's deadline on Today", () => {
    const missed = makeTask({ id: "missed", due_date: YESTERDAY, due_kind: "by" });
    const dueToday = makeTask({ id: "due-today", due_date: TODAY, due_kind: "by" });

    expect(isUnfinished(missed, TODAY)).toBe(true);
    expect(isUnfinished(dueToday, TODAY)).toBe(false);
    expect(proposeRollover([missed, dueToday], TODAY).map((p) => [p.task.id, p.destination, p.reason])).toEqual([
      ["missed", "today", "deadline_passed"],
    ]);
  });

  it("sends a maybe task to Sunday when today is Saturday, and to next Saturday when today is Sunday", () => {
    const maybe = makeTask({ due_date: "2026-10-02", flexible: true });

    expect(nextWeekendDay(SATURDAY)).toBe(SUNDAY);
    expect(rolloverPatch(maybe, "weekend", SATURDAY)).toEqual({ due_date: SUNDAY, due_kind: "on" });
    expect(proposeRollover([maybe], SUNDAY).map((p) => [p.destination, p.reason])).toEqual([["weekend", "maybe"]]);
    expect(nextWeekendDay(SUNDAY)).toBe("2026-10-10");
    expect(rolloverPatch(maybe, "weekend", SUNDAY)).toEqual({ due_date: "2026-10-10", due_kind: "on" });
  });
});
