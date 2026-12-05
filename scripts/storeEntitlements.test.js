const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  applyProductionPush,
  provisioningProfileSummary,
  signedStoreProblems,
  useProductionPushEntitlement,
} = require("./storeEntitlements");

const DEVELOPMENT = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>aps-environment</key>
  <string>development</string>
  <key>com.apple.security.application-groups</key>
  <array><string>group.com.pacetasks.app</string></array>
</dict></plist>
`;

describe("useProductionPushEntitlement", () => {
  it("switches only the push environment, and leaves a widget file untouched", () => {
    const updated = useProductionPushEntitlement(DEVELOPMENT);
    expect(updated).toContain("<string>production</string>");
    expect(updated).not.toContain("development");
    expect(updated).toContain("group.com.pacetasks.app");
    expect(useProductionPushEntitlement(updated)).toBe(updated);
    expect(useProductionPushEntitlement("<plist><dict></dict></plist>")).not.toContain("aps-environment");
  });

  it("rewrites the generated entitlements and skips Pods", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "pace-entitlements-"));
    const appFile = path.join(root, "PaceTasks.entitlements");
    const podsFile = path.join(root, "Pods", "Ignored.entitlements");
    fs.mkdirSync(path.dirname(podsFile));
    fs.writeFileSync(appFile, DEVELOPMENT);
    fs.writeFileSync(podsFile, DEVELOPMENT);
    expect(applyProductionPush(root)).toEqual([appFile]);
    expect(fs.readFileSync(appFile, "utf8")).toContain("production");
    expect(fs.readFileSync(podsFile, "utf8")).toContain("development");
  });
});

const STORE_APP = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>aps-environment</key><string>production</string>
  <key>com.apple.developer.applesignin</key><array><string>Default</string></array>
  <key>com.apple.security.application-groups</key><array><string>group.com.pacetasks.app</string></array>
</dict></plist>`;

const STORE_WIDGET = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>com.apple.security.application-groups</key><array><string>group.com.pacetasks.app</string></array>
</dict></plist>`;

describe("signedStoreProblems", () => {
  it("accepts a re-signed app and widget", () => {
    expect(signedStoreProblems({ appEntitlements: STORE_APP, extensions: [{ name: "DeskfocusWidget.appex", entitlements: STORE_WIDGET }] })).toEqual([]);
  });

  it("reports every problem on the app and the widget together", () => {
    const development = STORE_APP
      .replace("production", "development")
      .replace("</dict>", "<key>get-task-allow</key><true/></dict>");
    const problems = signedStoreProblems({
      appEntitlements: development,
      extensions: [{ name: "DeskfocusWidget.appex", entitlements: "<plist><dict><key>get-task-allow</key><true/></dict></plist>" }],
    });
    expect(problems).toEqual([
      "PaceTasks: aps-environment is development, expected production",
      "PaceTasks: get-task-allow is true",
      "DeskfocusWidget.appex: missing App Group group.com.pacetasks.app",
      "DeskfocusWidget.appex: get-task-allow is true",
    ]);
  });

  it("names a development profile and an App Store profile", () => {
    const development = `<plist><dict>
      <key>Name</key><string>iOS Team Provisioning Profile: com.pacetasks.app</string>
      <key>ProvisionedDevices</key><array><string>UDID</string></array>
      <key>Entitlements</key><dict><key>get-task-allow</key><true/></dict>
    </dict></plist>`;
    const store = `<plist><dict><key>Name</key><string>iOS Team Store Provisioning Profile: com.pacetasks.app</string></dict></plist>`;
    expect(provisioningProfileSummary(development)).toEqual({
      name: "iOS Team Provisioning Profile: com.pacetasks.app",
      type: "development",
    });
    expect(provisioningProfileSummary(store)).toEqual({
      name: "iOS Team Store Provisioning Profile: com.pacetasks.app",
      type: "app-store",
    });
  });
});
