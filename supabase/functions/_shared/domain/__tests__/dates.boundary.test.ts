import { addDays, daysBetween, startOfWeek, toLocalDateKey, toLocalTimeOfDay } from "../dates";

const ROME = "Europe/Rome";

describe("Europe/Rome DST and year-end boundaries", () => {
  it("keeps the local calendar day across the spring-forward night of 29 March 2026", () => {
    // 01:30 CET, then 03:30 CEST after the skipped hour, then just after local midnight.
    expect(toLocalDateKey(new Date("2026-03-29T00:30:00.000Z"), ROME)).toBe("2026-03-29");
    expect(toLocalTimeOfDay(new Date("2026-03-29T00:30:00.000Z"), ROME)).toBe("01:30");
    expect(toLocalDateKey(new Date("2026-03-29T01:30:00.000Z"), ROME)).toBe("2026-03-29");
    expect(toLocalTimeOfDay(new Date("2026-03-29T01:30:00.000Z"), ROME)).toBe("03:30");
    expect(toLocalDateKey(new Date("2026-03-28T23:30:00.000Z"), ROME)).toBe("2026-03-29");
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
  });

  it("keeps the local calendar day across the fall-back night of 25 October 2026", () => {
    // Both 02:30 CEST and 02:30 CET fall on the 25th; midnight still belongs to that day.
    expect(toLocalDateKey(new Date("2026-10-24T22:30:00.000Z"), ROME)).toBe("2026-10-25");
    expect(toLocalTimeOfDay(new Date("2026-10-25T00:30:00.000Z"), ROME)).toBe("02:30");
    expect(toLocalDateKey(new Date("2026-10-25T00:30:00.000Z"), ROME)).toBe("2026-10-25");
    expect(toLocalTimeOfDay(new Date("2026-10-25T01:30:00.000Z"), ROME)).toBe("02:30");
    expect(toLocalDateKey(new Date("2026-10-25T01:30:00.000Z"), ROME)).toBe("2026-10-25");
    expect(toLocalDateKey(new Date("2026-10-25T23:30:00.000Z"), ROME)).toBe("2026-10-26");
    expect(addDays("2026-10-24", 1)).toBe("2026-10-25");
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });

  it("rolls the local day from 31 December to 1 January in Europe/Rome", () => {
    expect(toLocalDateKey(new Date("2026-12-31T22:30:00.000Z"), ROME)).toBe("2026-12-31");
    expect(toLocalTimeOfDay(new Date("2026-12-31T22:30:00.000Z"), ROME)).toBe("23:30");
    expect(toLocalDateKey(new Date("2026-12-31T23:00:00.000Z"), ROME)).toBe("2027-01-01");
    expect(toLocalTimeOfDay(new Date("2026-12-31T23:00:00.000Z"), ROME)).toBe("00:00");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(startOfWeek("2026-12-31")).toBe("2026-12-28");
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });
});
