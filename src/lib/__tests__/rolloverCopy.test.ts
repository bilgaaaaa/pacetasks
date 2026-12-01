import { destinationLabel, reasonLabel, ROLLOVER_DESTINATION_OPTIONS } from "../rolloverCopy";

describe("rolloverCopy", () => {
  it("offers every destination with a label", () => {
    expect(ROLLOVER_DESTINATION_OPTIONS.map((o) => o.label)).toEqual(["Today", "Tomorrow", "Weekend", "Someday"]);
    expect(destinationLabel("someday")).toBe("Someday");
  });

  it("explains a proposal only when there is something to say", () => {
    expect(reasonLabel("deadline_passed")).toBe("Deadline passed");
    expect(reasonLabel("fits_today")).toBeNull();
    expect(reasonLabel(null)).toBeNull();
  });
});
