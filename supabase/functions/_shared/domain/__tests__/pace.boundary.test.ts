import { PACE_POLICY, buildPaceModel, expectedMinutes } from "../pace";
import { makeTask } from "../testing/makeTask";
import type { Task } from "../task";

// A finished, timed run; `order` is minutes after midnight so the latest runs survive the history cap.
function timedRun(title: string, estimated: number, actual: number, order: number): Task {
  const stamp = new Date(Date.UTC(2026, 10, 16, 0, order, 0)).toISOString();
  return makeTask({
    id: `${title}-${order}`,
    title,
    estimated_minutes: estimated,
    actual_minutes: actual,
    status: "done",
    created_at: stamp,
    completed_at: stamp,
  });
}

function timedRuns(count: number, estimated: number, actual: number, titlePrefix = "T"): Task[] {
  return Array.from({ length: count }, (_, i) => timedRun(`${titlePrefix}${i}`, estimated, actual, i + 1));
}

describe("pace boundary values", () => {
  it("keeps the typed estimate after one timing and switches to the usual length at two", () => {
    const once = buildPaceModel([timedRun("Email", 20, 40, 1)]);
    expect(once.byTitle.get("email")?.timings).toBe(PACE_POLICY.minTimingsForTask - 1);
    expect(expectedMinutes(makeTask({ title: "Email", estimated_minutes: 20 }), once)).toBe(20);

    const twice = buildPaceModel([timedRun("Email", 20, 40, 1), timedRun("Email", 20, 50, 2)]);
    expect(twice.byTitle.get("email")?.timings).toBe(PACE_POLICY.minTimingsForTask);
    expect(expectedMinutes(makeTask({ title: "Email", estimated_minutes: 20 }), twice)).toBe(45);
  });

  it("trusts the overall pace at five timed tasks and not at four", () => {
    expect(buildPaceModel(timedRuns(PACE_POLICY.minTimedTasksForRatio - 1, 10, 15)).ratio).toBeNull();
    expect(buildPaceModel(timedRuns(PACE_POLICY.minTimedTasksForRatio, 10, 15)).ratio).toBeCloseTo(1.5);
  });

  it("keeps a ratio that lands exactly on 0.5 or 2.0, and clamps past those ends", () => {
    const n = PACE_POLICY.minTimedTasksForRatio;
    expect(buildPaceModel(timedRuns(n, 10, 5)).ratio).toBe(PACE_POLICY.minRatio);
    expect(buildPaceModel(timedRuns(n, 10, 20)).ratio).toBe(PACE_POLICY.maxRatio);
    expect(buildPaceModel(timedRuns(n, 10, 4)).ratio).toBe(PACE_POLICY.minRatio);
    expect(buildPaceModel(timedRuns(n, 10, 21)).ratio).toBe(PACE_POLICY.maxRatio);
  });

  it("counts the latest 300 timed tasks and drops the 301st", () => {
    const kept = timedRuns(PACE_POLICY.historyLimit, 10, 10, "kept");
    const dropped = timedRun("ancient", 10, 100, 0);
    const atLimit = buildPaceModel(kept);
    const overLimit = buildPaceModel([...kept, dropped]);

    expect(atLimit.byTitle.size).toBe(PACE_POLICY.historyLimit);
    expect(atLimit.ratio).toBe(1);
    expect(overLimit.byTitle.has("ancient")).toBe(false);
    expect(overLimit.byTitle.size).toBe(PACE_POLICY.historyLimit);
    expect(overLimit.ratio).toBe(1);
  });
});
