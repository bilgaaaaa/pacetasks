import { defaultUsualWeek, parseUsualWeek, workMinutesInPart } from "../usualWeek";

describe("usualWeek", () => {
  const week = defaultUsualWeek(9, 18);

  it("works Monday to Friday by default", () => {
    expect(week).toHaveLength(7);
    expect(week[0].workDay).toBe(false); // Sunday
    expect(week[1].workDay).toBe(true); // Monday
    expect(week[5].workDay).toBe(true); // Friday
    expect(week[6].workDay).toBe(false); // Saturday
    expect(week[3]).toEqual({ workDay: true, startHour: 9, endHour: 18 });
  });

  it("counts the work inside each part of a work day", () => {
    expect(workMinutesInPart(week, "2026-12-02", "morning")).toBe(180); // Wednesday, 9–12
    expect(workMinutesInPart(week, "2026-12-02", "afternoon")).toBe(360);
    expect(workMinutesInPart(week, "2026-12-02", "evening")).toBe(0);
  });

  it("counts no work on a day off", () => {
    expect(workMinutesInPart(week, "2026-12-05", "morning")).toBe(0); // Saturday
  });

  it("falls back when the stored value is not a week", () => {
    expect(parseUsualWeek("nonsense", week)).toBe(week);
    expect(parseUsualWeek(null, week)).toBe(week);
  });

  it("falls back when a day is missing", () => {
    expect(parseUsualWeek(week.slice(0, 6), week)).toBe(week);
  });

  it("falls back when a day ends before it starts", () => {
    const broken = week.map((day, i) => (i === 3 ? { workDay: true, startHour: 18, endHour: 9 } : day));
    expect(parseUsualWeek(broken, week)).toBe(week);
  });

  it("falls back on hours outside the day or of the wrong type", () => {
    expect(parseUsualWeek(week.map((d, i) => (i === 1 ? { ...d, endHour: 24 } : d)), week)).toBe(week);
    expect(parseUsualWeek(week.map((d, i) => (i === 1 ? { ...d, startHour: "9" } : d)), week)).toBe(week);
    expect(parseUsualWeek(week.map((d, i) => (i === 1 ? { ...d, workDay: "yes" } : d)), week)).toBe(week);
  });

  it("keeps a valid stored week, with only the fields it knows", () => {
    const stored = defaultUsualWeek(8, 14).map((day) => ({ ...day, extra: "ignored" }));
    expect(parseUsualWeek(stored, week)).toEqual(defaultUsualWeek(8, 14));
  });
});
