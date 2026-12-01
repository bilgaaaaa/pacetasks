import { setLanguage } from "../../i18n";
import { tr } from "../../i18n/tr";
import { dayEyebrow, greetingForHour, PART_TITLES, totalsLine, WHAT_NOW_LABEL } from "../todayCopy";

describe("todayCopy", () => {
  it("greets by the part of the day, with a calm line late at night", () => {
    expect([5, 11].map(greetingForHour)).toEqual(["Good morning", "Good morning"]);
    expect([12, 17].map(greetingForHour)).toEqual(["Good afternoon", "Good afternoon"]);
    expect([18, 23, 0, 4].map(greetingForHour)).toEqual(Array(4).fill("Good evening"));
  });

  it("keeps the totals as a short secondary line", () => {
    expect(totalsLine(13, 343)).toBe("13 tasks · about 343 min");
    expect(totalsLine(1, 5)).toBe("1 task · about 5 min");
    expect(totalsLine(0, 0)).toBe("Nothing left for today");
  });

  it("names the parts of the day in English, Italian and Turkish", () => {
    expect([PART_TITLES.morning, PART_TITLES.afternoon, PART_TITLES.evening, PART_TITLES.anytime]).toEqual([
      "Morning",
      "Afternoon",
      "Evening",
      "Any time",
    ]);
    setLanguage("it");
    expect([PART_TITLES.morning, PART_TITLES.afternoon, PART_TITLES.evening, PART_TITLES.anytime]).toEqual([
      "Mattina",
      "Pomeriggio",
      "Sera",
      "In qualsiasi momento",
    ]);
    setLanguage("en");
    expect([tr.Morning, tr.Afternoon, tr.Evening, tr["Any time"], tr[WHAT_NOW_LABEL]]).toEqual([
      "Sabah",
      "Öğleden sonra",
      "Akşam",
      "Herhangi bir zaman",
      "Şimdi ne?",
    ]);
  });

  it("labels the shown day over the title", () => {
    expect(dayEyebrow("2026-10-04")).toBe("SUNDAY · OCTOBER 4");
  });
});
