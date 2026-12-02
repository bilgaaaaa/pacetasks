// prebuild writes the build number into the app's Info.plist and the widget's
// build setting, but leaves the app target's CURRENT_PROJECT_VERSION at 1.
// The widget is also marked iPhone+iPad, which App Store Connect rejects for
// this iPhone-only app. Both are fixed here, before xcodebuild, and the push
// entitlement is switched to production for the store.
const fs = require("fs");
const path = require("path");
const { applyProductionPush } = require("./storeEntitlements");

function applyProjectBuildNumber(pbxproj, buildNumber) {
  if (!/^\d+(\.\d+){0,2}$/.test(String(buildNumber))) {
    throw new Error("build number is not a CFBundleVersion");
  }
  if (!pbxproj.includes("CURRENT_PROJECT_VERSION")) {
    throw new Error("Xcode project has no CURRENT_PROJECT_VERSION");
  }
  return pbxproj.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${buildNumber};`);
}

// The app does not support iPad. An embedded extension that does is rejected on upload.
function applyIphoneOnlyDeviceFamily(pbxproj) {
  return pbxproj.replace(/TARGETED_DEVICE_FAMILY = "1,2";/g, "TARGETED_DEVICE_FAMILY = 1;");
}

function findProject(iosDir) {
  const entries = fs.readdirSync(iosDir).filter((name) => name.endsWith(".xcodeproj"));
  if (entries.length !== 1) throw new Error(`Expected one Xcode project in ${iosDir}`);
  return path.join(iosDir, entries[0], "project.pbxproj");
}

function prepareIosArchive(iosDir, buildNumber, { iphoneOnly }) {
  const changedEntitlements = applyProductionPush(iosDir);
  const project = findProject(iosDir);
  let text = fs.readFileSync(project, "utf8");
  text = applyProjectBuildNumber(text, buildNumber);
  if (iphoneOnly) text = applyIphoneOnlyDeviceFamily(text);
  fs.writeFileSync(project, text);
  return { changedEntitlements, project };
}

function supportsTablet(appJson) {
  return appJson?.expo?.ios?.supportsTablet !== false;
}

if (require.main === module) {
  const iosDir = process.argv[2];
  const buildNumber = process.argv[3];
  if (!iosDir || !buildNumber) {
    console.error("usage: node scripts/prepareIosArchive.js <ios-directory> <build-number>");
    process.exit(1);
  }
  const appJson = JSON.parse(fs.readFileSync("app.json", "utf8"));
  const iphoneOnly = !supportsTablet(appJson);
  const { changedEntitlements, project } = prepareIosArchive(iosDir, buildNumber, { iphoneOnly });
  console.error(
    `[prepareIosArchive] build ${buildNumber} in ${project}` +
      (iphoneOnly ? ", iPhone only" : "") +
      (changedEntitlements.length ? `, production push in ${changedEntitlements.length} file(s)` : "")
  );
}

module.exports = {
  applyProjectBuildNumber,
  applyIphoneOnlyDeviceFamily,
  prepareIosArchive,
  supportsTablet,
};
