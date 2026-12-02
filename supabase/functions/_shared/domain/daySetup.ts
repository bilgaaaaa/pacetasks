import { addDays } from "./dates.ts";
import { HOME_PLACE_ID } from "./places.ts";
import type { Duty } from "./places.ts";
import type { DayPart } from "./task.ts";

// Day setups: what one date looks like for the user (where they are, which
// duties apply). The planner reads them to keep "home" tasks at home and to take
// duties out of the evening. Mirrors a public.day_setups row.

// One date's setup. `placeId` null means Home. "suggested" setups come from the
// learned routine; "user" ones were set or confirmed by the user.
export interface DaySetup {
  date: string; // "YYYY-MM-DD"
  placeId: string | null;
  dutyIds: string[];
  source: "suggested" | "user";
}

// The setup for a date. A day nobody set up is an ordinary day at home, so the
// planner never needs the user to set up every day.
export function setupFor(setups: DaySetup[], dateKey: string): DaySetup {
  return setups.find((setup) => setup.date === dateKey) ?? { date: dateKey, placeId: null, dutyIds: [], source: "user" };
}

function isHome(setup: DaySetup): boolean {
  return setup.placeId === null || setup.placeId === HOME_PLACE_ID;
}

// Whether the user is at home in one part of a date. A day's place is where they
// spend that evening and the next morning, so the morning follows the day before.
export function whereForPart(setups: DaySetup[], dateKey: string, part: DayPart): "home" | "away" {
  const setup = part === "morning" ? setupFor(setups, addDays(dateKey, -1)) : setupFor(setups, dateKey);
  return isHome(setup) ? "home" : "away";
}

// Minutes the day's duties take, wherever the user is. A duty the user has since
// deleted counts nothing, and a duty listed twice counts once.
export function dutyMinutes(setup: DaySetup, duties: Duty[]): number {
  return [...new Set(setup.dutyIds)].reduce(
    (total, id) => total + (duties.find((duty) => duty.id === id)?.minutes ?? 0),
    0
  );
}
