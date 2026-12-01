import { dutyMinutes, setupFor, whereForPart } from "../daySetup";
import type { DaySetup } from "../daySetup";

const AWAY_WEDNESDAY: DaySetup[] = [{ date: "2026-12-02", placeId: "luigi", dutyIds: [], source: "user" }];

describe("daySetup", () => {
  it("treats a day nobody set up as a plain day at home", () => {
    expect(setupFor([], "2026-12-02")).toEqual({ date: "2026-12-02", placeId: null, dutyIds: [], source: "user" });
  });

  it("returns the stored setup for its day", () => {
    expect(setupFor(AWAY_WEDNESDAY, "2026-12-02")).toBe(AWAY_WEDNESDAY[0]);
  });

  it("is away that evening and the next morning", () => {
    expect(whereForPart(AWAY_WEDNESDAY, "2026-12-02", "evening")).toBe("away");
    expect(whereForPart(AWAY_WEDNESDAY, "2026-12-03", "morning")).toBe("away");
  });

  it("is home again the evening after", () => {
    expect(whereForPart(AWAY_WEDNESDAY, "2026-12-03", "evening")).toBe("home");
  });

  it("uses the day's own place in the afternoon and the night before's in the morning", () => {
    expect(whereForPart(AWAY_WEDNESDAY, "2026-12-02", "afternoon")).toBe("away");
    expect(whereForPart(AWAY_WEDNESDAY, "2026-12-02", "morning")).toBe("home");
  });

  it("counts the minutes of the day's known duties", () => {
    const duties = [
      { id: "bruno", name: "Bruno with me", minutes: 60 },
      { id: "gym", name: "Gym", minutes: 45 },
    ];
    const setup: DaySetup = { date: "2026-12-02", placeId: null, dutyIds: ["bruno", "gym", "gone"], source: "user" };
    expect(dutyMinutes(setup, duties)).toBe(105);
    expect(dutyMinutes({ ...setup, dutyIds: ["gone"] }, duties)).toBe(0);
  });
});
