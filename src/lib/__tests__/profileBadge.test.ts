import { profileInitials } from "../profileBadge";

describe("profileInitials", () => {
  it("takes the first letter of each name, upper case", () => {
    expect(profileInitials("bilge", "özcan")).toBe("BÖ");
  });

  it("works with one name, and gives nothing without a name", () => {
    expect(profileInitials(" Bilge ", "")).toBe("B");
    expect(profileInitials(null, null)).toBeNull();
    expect(profileInitials("  ", undefined)).toBeNull();
  });
});
