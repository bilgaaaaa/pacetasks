import { HOME_PLACE_ID, PLACE_LIMITS, parseDuties, parsePlaces } from "../places";

describe("parsePlaces", () => {
  it("keeps valid places, trims names, drops duplicates, Home and junk", () => {
    expect(
      parsePlaces([{ id: "luigi", name: " Luigi's " }, { id: "luigi", name: "x" }, { id: HOME_PLACE_ID, name: "Home" }, 3])
    ).toEqual([{ id: "luigi", name: "Luigi's" }]);
  });

  it("reads anything that is not a list as no places", () => {
    expect(parsePlaces(null)).toEqual([]);
    expect(parsePlaces("luigi")).toEqual([]);
    expect(parsePlaces({ id: "luigi", name: "Luigi's" })).toEqual([]);
  });

  it("drops places with a wrong type, an empty or too long name", () => {
    expect(
      parsePlaces([
        { id: 7, name: "Seven" },
        { id: "", name: "No id" },
        { id: "blank", name: "   " },
        { id: "long", name: "x".repeat(PLACE_LIMITS.nameMaxLength + 1) },
        { id: "ok", name: "x".repeat(PLACE_LIMITS.nameMaxLength) },
      ])
    ).toEqual([{ id: "ok", name: "x".repeat(PLACE_LIMITS.nameMaxLength) }]);
  });

  it("keeps at most the allowed number of places", () => {
    const many = Array.from({ length: PLACE_LIMITS.maxPlaces + 3 }, (_, i) => ({ id: `p${i}`, name: `Place ${i}` }));
    expect(parsePlaces(many)).toHaveLength(PLACE_LIMITS.maxPlaces);
    expect(parsePlaces(many)[0]).toEqual({ id: "p0", name: "Place 0" });
  });
});

describe("parseDuties", () => {
  it("keeps only duties with a name and minutes inside the limits", () => {
    expect(
      parseDuties([
        { id: "bruno", name: "Bruno with me", minutes: 60 },
        { id: "z", name: "", minutes: 10 },
        { id: "y", name: "Long", minutes: 9999 },
      ])
    ).toEqual([{ id: "bruno", name: "Bruno with me", minutes: 60 }]);
  });

  it("drops minutes that are too short, not whole or not numbers, and duplicate ids", () => {
    expect(
      parseDuties([
        { id: "a", name: "Short", minutes: PLACE_LIMITS.minDutyMinutes - 1 },
        { id: "b", name: "Half", minutes: 12.5 },
        { id: "c", name: "Text", minutes: "60" },
        { id: "d", name: "Gym", minutes: PLACE_LIMITS.minDutyMinutes },
        { id: "d", name: "Gym again", minutes: 30 },
      ])
    ).toEqual([{ id: "d", name: "Gym", minutes: PLACE_LIMITS.minDutyMinutes }]);
  });

  it("reads anything that is not a list as no duties, and caps the count", () => {
    expect(parseDuties(undefined)).toEqual([]);
    const many = Array.from({ length: PLACE_LIMITS.maxDuties + 1 }, (_, i) => ({ id: `d${i}`, name: `Duty ${i}`, minutes: 30 }));
    expect(parseDuties(many)).toHaveLength(PLACE_LIMITS.maxDuties);
  });
});
