const fs = require("fs");
const os = require("os");
const path = require("path");
const { applyProductionPush, useProductionPushEntitlement } = require("./storeEntitlements");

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
