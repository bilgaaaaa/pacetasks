// xcodebuild splits a command-line build setting on the first "=".
// CODE_SIGN_IDENTITY[sdk=iphoneos*]=- is then a profile named "iphoneos*]=",
// which is the error from the first TestFlight (macOS runner) archive.
// An xcconfig keeps the sdk condition in the key. -xcconfig applies it to every target.
const BUILD_NUMBER = /^\d+(\.\d+){0,2}$/;
const TEAM_ID = /^[A-Za-z0-9]{10}$/;

function assignment(key, value) {
  return `${key} = ${value}`;
}

function sharedSettings(buildNumber) {
  if (!BUILD_NUMBER.test(String(buildNumber))) {
    throw new Error("build number is not a CFBundleVersion");
  }
  return [assignment("CURRENT_PROJECT_VERSION", String(buildNumber)), assignment("TARGETED_DEVICE_FAMILY", "1")];
}

// Archive with no Apple secrets: ad-hoc identity, no team and no profile.
function unsignedArchiveXcconfig(buildNumber) {
  return [
    "// Ad-hoc archive. No certificate and no provisioning profile.",
    assignment("CODE_SIGN_STYLE", "Manual"),
    assignment("CODE_SIGN_IDENTITY", "-"),
    assignment("CODE_SIGN_IDENTITY[sdk=iphoneos*]", "-"),
    assignment("DEVELOPMENT_TEAM", ""),
    assignment("PROVISIONING_PROFILE_SPECIFIER", ""),
    assignment("PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]", ""),
    assignment("AD_HOC_CODE_SIGNING_ALLOWED", "YES"),
    assignment("CODE_SIGNING_ALLOWED", "YES"),
    assignment("CODE_SIGNING_REQUIRED", "NO"),
    ...sharedSettings(buildNumber),
    "",
  ].join("\n");
}

// Archive that will be uploaded. Automatic signing, the store identity, and an
// empty profile specifier so Xcode creates the profiles with the API key.
function appStoreArchiveXcconfig(buildNumber, teamId) {
  if (!TEAM_ID.test(String(teamId))) {
    throw new Error("APPLE_TEAM_ID should be the 10-character team id");
  }
  return [
    "// Automatic App Store signing. The sdk line overrides the project's iPhone Developer identity.",
    assignment("CODE_SIGN_STYLE", "Automatic"),
    assignment("DEVELOPMENT_TEAM", teamId),
    assignment("CODE_SIGN_IDENTITY", "Apple Distribution"),
    assignment("CODE_SIGN_IDENTITY[sdk=iphoneos*]", "Apple Distribution"),
    assignment("PROVISIONING_PROFILE_SPECIFIER", ""),
    assignment("PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]", ""),
    assignment("CODE_SIGNING_ALLOWED", "YES"),
    assignment("CODE_SIGNING_REQUIRED", "YES"),
    ...sharedSettings(buildNumber),
    "",
  ].join("\n");
}

function signingXcconfig(mode, buildNumber, teamId) {
  if (mode === "unsigned") return unsignedArchiveXcconfig(buildNumber);
  if (mode === "app-store") return appStoreArchiveXcconfig(buildNumber, teamId);
  throw new Error("mode must be unsigned or app-store");
}

// Split on " = " so a condition's "=" stays in the key. Used by the tests.
function xcconfigAssignments(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    if (!line || line.startsWith("//")) continue;
    const split = line.indexOf(" = ");
    if (split < 0) throw new Error(`xcconfig line has no assignment: ${line}`);
    rows.push([line.slice(0, split), line.slice(split + 3)]);
  }
  return rows;
}

if (require.main === module) {
  try {
    const [mode, buildNumber, teamId] = process.argv.slice(2);
    process.stdout.write(signingXcconfig(mode, buildNumber, teamId));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = {
  signingXcconfig,
  unsignedArchiveXcconfig,
  appStoreArchiveXcconfig,
  xcconfigAssignments,
};
