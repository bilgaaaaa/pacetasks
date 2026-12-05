const { appStoreArchiveXcconfig, signingXcconfig, unsignedArchiveXcconfig, xcconfigAssignments } = require("./signingXcconfig");

function mapOf(text) {
  return Object.fromEntries(xcconfigAssignments(text));
}

describe("signingXcconfig", () => {
  it("puts sdk conditions in the key for an unsigned archive", () => {
    const text = unsignedArchiveXcconfig("42");
    const settings = mapOf(text);
    expect(settings).toMatchObject({
      CODE_SIGN_STYLE: "Manual",
      CODE_SIGN_IDENTITY: "-",
      "CODE_SIGN_IDENTITY[sdk=iphoneos*]": "-",
      DEVELOPMENT_TEAM: "",
      PROVISIONING_PROFILE_SPECIFIER: "",
      "PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]": "",
      AD_HOC_CODE_SIGNING_ALLOWED: "YES",
      CODE_SIGNING_ALLOWED: "YES",
      CODE_SIGNING_REQUIRED: "NO",
      CURRENT_PROJECT_VERSION: "42",
      TARGETED_DEVICE_FAMILY: "1",
    });
    expect(text).not.toContain("iphoneos*]=");
  });

  it("asks automatic signing for an App Store archive", () => {
    const settings = mapOf(appStoreArchiveXcconfig("43", "835R3WR9AL"));
    expect(settings).toMatchObject({
      CODE_SIGN_STYLE: "Automatic",
      DEVELOPMENT_TEAM: "835R3WR9AL",
      CODE_SIGN_IDENTITY: "Apple Distribution",
      "CODE_SIGN_IDENTITY[sdk=iphoneos*]": "Apple Distribution",
      PROVISIONING_PROFILE_SPECIFIER: "",
      "PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]": "",
      CODE_SIGNING_ALLOWED: "YES",
      CODE_SIGNING_REQUIRED: "YES",
      CURRENT_PROJECT_VERSION: "43",
      TARGETED_DEVICE_FAMILY: "1",
    });
  });

  it("refuses a build number or a team id Apple would reject", () => {
    expect(() => signingXcconfig("unsigned", "2026-12-05")).toThrow(/CFBundleVersion/);
    expect(() => signingXcconfig("app-store", "1", "")).toThrow(/APPLE_TEAM_ID/);
    expect(() => signingXcconfig("other", "1")).toThrow(/unsigned or app-store/);
  });
});
