// Places and duties the user names for Plan my week. Stored as JSON in
// user_settings.places / duties, so these parsers are the only way the app and
// the planner read them: anything malformed is dropped, never thrown.

// Home is always there and cannot be deleted, so it is never stored as a place.
export const HOME_PLACE_ID = "home";

// Limits that keep the setup sheets short and a stored list from growing without end.
export const PLACE_LIMITS = {
  nameMaxLength: 30,
  maxPlaces: 10,
  maxDuties: 10,
  minDutyMinutes: 5,
  maxDutyMinutes: 480,
} as const;

// An away place ("Luigi's"): a day there makes that evening and the next morning away.
export interface Place {
  id: string;
  name: string;
}

// Something that takes time out of a day wherever the user is ("Bruno with me", 60 minutes).
export interface Duty {
  id: string;
  name: string;
  minutes: number;
}

// The id and trimmed name of a stored entry, or null when either is unusable.
function readNamed(value: unknown): { id: string; name: string; raw: Record<string, unknown> } | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || raw.id.trim() === "" || typeof raw.name !== "string") return null;
  const name = raw.name.trim();
  if (name === "" || name.length > PLACE_LIMITS.nameMaxLength) return null;
  return { id: raw.id, name, raw };
}

// Keeps the first entry for each id, up to `max`, so a duplicated id can never
// point at two different things.
function uniqueById<T extends { id: string }>(items: (T | null)[], max: number): T[] {
  const seen = new Set<string>();
  const kept: T[] = [];
  for (const item of items) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    kept.push(item);
    if (kept.length === max) break;
  }
  return kept;
}

// The user's away places from stored JSON. Home is implicit, so an entry using
// its id is dropped rather than shown twice.
export function parsePlaces(value: unknown): Place[] {
  if (!Array.isArray(value)) return [];
  const places = value.map((entry): Place | null => {
    const named = readNamed(entry);
    if (!named || named.id === HOME_PLACE_ID) return null;
    return { id: named.id, name: named.name };
  });
  return uniqueById(places, PLACE_LIMITS.maxPlaces);
}

// The user's duties from stored JSON. Minutes must be whole and inside the
// limits, so one bad entry can't wipe out an evening.
export function parseDuties(value: unknown): Duty[] {
  if (!Array.isArray(value)) return [];
  const duties = value.map((entry): Duty | null => {
    const named = readNamed(entry);
    if (!named) return null;
    const minutes = named.raw.minutes;
    if (
      typeof minutes !== "number" ||
      !Number.isInteger(minutes) ||
      minutes < PLACE_LIMITS.minDutyMinutes ||
      minutes > PLACE_LIMITS.maxDutyMinutes
    ) {
      return null;
    }
    return { id: named.id, name: named.name, minutes };
  });
  return uniqueById(duties, PLACE_LIMITS.maxDuties);
}
