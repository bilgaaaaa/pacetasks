const fs = require("fs");
const os = require("os");
const path = require("path");
const { applyIphoneOnlyDeviceFamily, applyProjectBuildNumber, prepareIosArchive } = require("./prepareIosArchive");

const PROJECT = `
CURRENT_PROJECT_VERSION = 1;
PRODUCT_BUNDLE_IDENTIFIER = com.pacetasks.app;
TARGETED_DEVICE_FAMILY = 1;
CURRENT_PROJECT_VERSION = 42;
PRODUCT_BUNDLE_IDENTIFIER = com.pacetasks.app.deskfocus;
TARGETED_DEVICE_FAMILY = "1,2";
`;

describe("prepareIosArchive", () => {
  it("gives every target the store build number and drops iPad from extensions", () => {
    const updated = applyIphoneOnlyDeviceFamily(applyProjectBuildNumber(PROJECT, "43"));
    expect(updated).not.toContain("CURRENT_PROJECT_VERSION = 1;");
    expect(updated).not.toContain("CURRENT_PROJECT_VERSION = 42;");
    expect(updated.match(/CURRENT_PROJECT_VERSION = 43;/g)).toHaveLength(2);
    expect(updated).not.toContain('"1,2"');
    expect(updated).toContain("TARGETED_DEVICE_FAMILY = 1;");
  });

  it("refuses a build number that is not a CFBundleVersion", () => {
    expect(() => applyProjectBuildNumber(PROJECT, "20261202T2100")).toThrow(/CFBundleVersion/);
  });

  it("writes the project and the push entitlement together", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "pace-archive-"));
    const projectDir = path.join(root, "PaceTasks.xcodeproj");
    fs.mkdirSync(projectDir);
    fs.writeFileSync(path.join(projectDir, "project.pbxproj"), PROJECT);
    fs.writeFileSync(
      path.join(root, "App.entitlements"),
      "<plist><dict><key>aps-environment</key><string>development</string></dict></plist>"
    );
    prepareIosArchive(root, "7", { iphoneOnly: true });
    const written = fs.readFileSync(path.join(projectDir, "project.pbxproj"), "utf8");
    expect(written).toContain("CURRENT_PROJECT_VERSION = 7;");
    expect(written).not.toContain('"1,2"');
    expect(fs.readFileSync(path.join(root, "App.entitlements"), "utf8")).toContain("production");
  });
});
