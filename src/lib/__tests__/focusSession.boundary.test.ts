import { focusPhaseAt, focusSecondsLeft, SharedFocusSession } from "../focusSession";

const NOW = Date.parse("2026-11-08T14:00:00Z");

const running: SharedFocusSession = {
  sessionId: "s1",
  paceTaskId: "task-1",
  taskTitle: "Write the report",
  phase: "running",
  endsAt: NOW + 25 * 60 * 1000,
  remainingSeconds: 25 * 60,
  plannedSeconds: 25 * 60,
};

describe("focus session timer boundaries", () => {
  it("is still running one millisecond before the end and finished at exactly zero", () => {
    expect(focusPhaseAt(running, running.endsAt! - 1)).toBe("running");
    expect(focusSecondsLeft(running, running.endsAt! - 1)).toBe(1);
    expect(focusPhaseAt(running, running.endsAt!)).toBe("finished");
    expect(focusSecondsLeft(running, running.endsAt!)).toBe(0);
  });

  it("reads more time left when the clock moves backwards after a saved session is restored", () => {
    const restored: SharedFocusSession = { ...running, endsAt: NOW + 10 * 60 * 1000, remainingSeconds: 10 * 60 };

    expect(focusPhaseAt(restored, NOW)).toBe("running");
    expect(focusSecondsLeft(restored, NOW)).toBe(10 * 60);
    // The restored end is still in the future; a clock that jumped back lengthens the remainder.
    expect(focusSecondsLeft(restored, NOW - 5 * 60 * 1000)).toBe(15 * 60);
    expect(focusPhaseAt(restored, NOW - 5 * 60 * 1000)).toBe("running");
  });
});
