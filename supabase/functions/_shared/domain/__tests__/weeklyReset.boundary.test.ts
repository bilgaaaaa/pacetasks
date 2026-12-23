import { startOfWeek, toLocalDateKey } from "../dates";
import { keepResetTask, keptIdsThisWeek } from "../weeklyReset";

// Tests run in Europe/Rome, so these instants are the last minute of Sunday and the first of Monday.
const SUNDAY_2359 = new Date("2026-10-04T21:59:00.000Z");
const MONDAY_0000 = new Date("2026-10-04T22:00:00.000Z");

describe("weekly reset week boundary", () => {
  it("keeps a task through Sunday 23:59 and offers it again at Monday 00:00", () => {
    const sundayKey = toLocalDateKey(SUNDAY_2359);
    const mondayKey = toLocalDateKey(MONDAY_0000);

    expect(sundayKey).toBe("2026-10-04");
    expect(mondayKey).toBe("2026-10-05");
    expect(startOfWeek(sundayKey)).toBe("2026-09-28");
    expect(startOfWeek(mondayKey)).toBe("2026-10-05");

    const kept = keepResetTask(null, "a", sundayKey);
    expect(kept).toEqual({ weekStart: "2026-09-28", taskIds: ["a"] });
    expect(keptIdsThisWeek(kept, sundayKey)).toEqual(["a"]);
    expect(keptIdsThisWeek(kept, mondayKey)).toEqual([]);
  });
});
