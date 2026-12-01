import { DEFAULT_APPEARANCE, parseAppearance } from "../appearance";

describe("parseAppearance", () => {
  it("returns defaults for missing or corrupt data", () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("not json")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("42")).toEqual(DEFAULT_APPEARANCE);
  });

  it("keeps valid values", () => {
    const stored = {
      themeMode: "dark",
      palette: "pastel",
      accent: "plum",
      groupBy: "place",
      quickWinMinutes: 10,
      language: "it",
      showCalendarOnToday: false,
    };
    expect(parseAppearance(JSON.stringify(stored))).toEqual(stored);
  });

  it("shows the calendar on Today by default, and keeps the choice made with the old Today switch", () => {
    expect(DEFAULT_APPEARANCE.showCalendarOnToday).toBe(true);
    expect(parseAppearance(JSON.stringify({ showCalendars: false })).showCalendarOnToday).toBe(false);
  });

  it("replaces unknown values field by field and clamps the quick-win limit", () => {
    const stored = {
      themeMode: "sepia",
      palette: "neon",
      accent: "ocean",
      groupBy: "none",
      quickWinMinutes: 90,
      language: "tr",
      showCalendarOnToday: "yes",
    };
    expect(parseAppearance(JSON.stringify(stored))).toEqual({
      themeMode: DEFAULT_APPEARANCE.themeMode,
      palette: DEFAULT_APPEARANCE.palette,
      accent: "ocean",
      groupBy: DEFAULT_APPEARANCE.groupBy,
      quickWinMinutes: 15,
      language: DEFAULT_APPEARANCE.language,
      showCalendarOnToday: DEFAULT_APPEARANCE.showCalendarOnToday,
    });
    expect(parseAppearance(JSON.stringify({ quickWinMinutes: 2.5 })).quickWinMinutes).toBe(
      DEFAULT_APPEARANCE.quickWinMinutes
    );
  });
});
