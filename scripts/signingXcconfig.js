// Signing for the GitHub archive. These settings are written onto PaceTasks and
// DeskfocusWidget only. A shared -xcconfig also reaches every Pod, and forcing
// CODE_SIGN_IDENTITY = Apple Distribution there conflicts with pods that are
// automatically signed for development (the second TestFlight run).
// An upload does not set CODE_SIGN_IDENTITY. Writing it as an empty string
// clears the identity, and Xcode then warns that the app "isn't code signed
// but requires entitlements" (TestFlight run 3). The project's own identity
// stays, with CODE_SIGN_STYLE = Automatic, so the archive is actually signed.
// exportArchive re-signs that archive for distribution.
const fs = require("fs");
const path = require("path");

const TEAM_ID = /^[A-Za-z0-9]{10}$/;
const APP_TARGETS = ["PaceTasks", "DeskfocusWidget"];
const RESOURCE_BUNDLE = "com.apple.product-type.bundle";

function assertTeamId(teamId) {
  if (!TEAM_ID.test(String(teamId))) {
    throw new Error("APPLE_TEAM_ID should be the 10-character team id");
  }
}

// Upload archive. No Apple Distribution identity: exportArchive adds that signature.
function appStoreTargetSettings(teamId) {
  assertTeamId(teamId);
  return {
    CODE_SIGN_STYLE: "Automatic",
    DEVELOPMENT_TEAM: teamId,
    PROVISIONING_PROFILE_SPECIFIER: "",
    "PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]": "",
    CODE_SIGNING_ALLOWED: "YES",
    CODE_SIGNING_REQUIRED: "YES",
  };
}

// Archive with no Apple secrets. Ad-hoc identity, no team and no profile.
function unsignedTargetSettings() {
  return {
    CODE_SIGN_STYLE: "Manual",
    CODE_SIGN_IDENTITY: "-",
    "CODE_SIGN_IDENTITY[sdk=iphoneos*]": "-",
    DEVELOPMENT_TEAM: "",
    PROVISIONING_PROFILE_SPECIFIER: "",
    "PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]": "",
    AD_HOC_CODE_SIGNING_ALLOWED: "YES",
    CODE_SIGNING_ALLOWED: "YES",
    CODE_SIGNING_REQUIRED: "NO",
  };
}

function targetSettings(mode, teamId) {
  if (mode === "unsigned") return unsignedTargetSettings();
  if (mode === "app-store") return appStoreTargetSettings(teamId);
  throw new Error("mode must be unsigned or app-store");
}

function formatSigningSettings(mode, teamId) {
  const settings = targetSettings(mode, teamId);
  const lines = [
    "// PaceTasks and DeskfocusWidget only. Not passed with -xcconfig, so Pods are left alone.",
    mode === "app-store"
      ? "// CODE_SIGN_IDENTITY is not set, so the target keeps its identity and is signed."
      : "// Ad-hoc identity. No certificate and no provisioning profile.",
  ];
  for (const [key, value] of Object.entries(settings)) lines.push(`${key} = ${value}`);
  return `${lines.join("\n")}\n`;
}

function formatPbxKey(key) {
  return /[^A-Za-z0-9_]/.test(key) ? `"${key}"` : key;
}

function formatPbxValue(value) {
  if (value === "") return '""';
  if (/[^A-Za-z0-9_./-]/.test(value)) return `"${value}"`;
  return value;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function listNativeTargets(pbxproj) {
  const start = pbxproj.indexOf("/* Begin PBXNativeTarget section */");
  const end = pbxproj.indexOf("/* End PBXNativeTarget section */");
  if (start < 0 || end < 0) throw new Error("The Xcode project has no native targets");
  const section = pbxproj.slice(start, end);
  const targets = [];
  const blockRe = /isa = PBXNativeTarget;\n([\s\S]*?)\n[ \t]*\};/g;
  let match;
  while ((match = blockRe.exec(section))) {
    const body = match[1];
    const list = body.match(/buildConfigurationList = ([A-Za-z0-9]{24})(?![A-Za-z0-9])/);
    const name = body.match(/\n[ \t]*name = "?([^";\n]+)"?;/);
    const productType = body.match(/\n[ \t]*productType = "?([^";\n]+)"?;/);
    if (!list || !name) continue;
    targets.push({
      name: name[1],
      productType: productType ? productType[1] : "",
      listId: list[1],
    });
  }
  return targets;
}

function configurationIds(pbxproj, listId) {
  const re = new RegExp(
    `${listId} /\\* Build configuration list[^*]*\\*/ = \\{[\\s\\S]*?buildConfigurations = \\(([\\s\\S]*?)\\);`
  );
  const match = pbxproj.match(re);
  if (!match) throw new Error(`No build configuration list ${listId}`);
  const ids = [...match[1].matchAll(/([A-Za-z0-9]{24})(?![A-Za-z0-9]) \/\* (?:Debug|Release) \*\//g)].map((found) => found[1]);
  if (ids.length === 0) throw new Error(`Configuration list ${listId} has no Debug or Release entries`);
  return ids;
}

function locateConfiguration(pbxproj, id) {
  const marker = new RegExp(`${id} /\\* (?:Debug|Release) \\*/ = \\{`);
  const found = marker.exec(pbxproj);
  if (!found) throw new Error(`Missing build configuration ${id}`);
  const lineStart = pbxproj.lastIndexOf("\n", found.index) + 1;
  const nameRel = pbxproj.slice(found.index).search(/\n[ \t]*name = /);
  if (nameRel < 0) throw new Error(`Build configuration ${id} has no name`);
  const end = pbxproj.indexOf("};", found.index + nameRel);
  if (end < 0) throw new Error(`Build configuration ${id} does not end`);
  return { lineStart, stop: end + 2, text: pbxproj.slice(lineStart, end + 2) };
}

function setSettingsInBlock(block, settings) {
  let next = block;
  const indent = (next.match(/\n([ \t]+)[A-Za-z0-9_"]+ = /) || [null, "\t\t\t\t"])[1];
  for (const [key, value] of Object.entries(settings)) {
    const keyText = formatPbxKey(key);
    const line = `${keyText} = ${formatPbxValue(value)};`;
    const pattern = new RegExp(`^([ \\t]*)${escapeRegExp(keyText)} = .*?;`, "m");
    if (pattern.test(next)) next = next.replace(pattern, `$1${line}`);
    else next = next.replace(/(buildSettings = \{\r?\n)/, `$1${indent}${line}\n`);
  }
  return next;
}

function applySettingsToLists(pbxproj, listIds, settings) {
  let next = pbxproj;
  for (const listId of listIds) {
    for (const id of configurationIds(next, listId)) {
      const block = locateConfiguration(next, id);
      const updated = setSettingsInBlock(block.text, settings);
      next = next.slice(0, block.lineStart) + updated + next.slice(block.stop);
    }
  }
  return next;
}

// App and widget only. Other targets in the project, and every Pod, are unchanged.
function applyAppSigning(pbxproj, mode, teamId) {
  const targets = listNativeTargets(pbxproj);
  const missing = APP_TARGETS.filter((name) => !targets.some((target) => target.name === name));
  if (missing.length > 0) throw new Error(`The Xcode project is missing ${missing.join(", ")}`);
  const listIds = targets.filter((target) => APP_TARGETS.includes(target.name)).map((target) => target.listId);
  return applySettingsToLists(pbxproj, listIds, targetSettings(mode, teamId));
}

// Resource bundles are not signed (they were part of the Pod identity conflict).
// An unsigned archive also turns signing off for every other pod, so no team is required.
// An upload gives automatic pod targets the team and does not set an identity.
function applyPodSigning(pbxproj, mode, teamId) {
  if (mode === "app-store") assertTeamId(teamId);
  const targets = listNativeTargets(pbxproj);
  let next = pbxproj;
  for (const target of targets) {
    const bundle = target.productType === RESOURCE_BUNDLE;
    if (bundle || mode === "unsigned") {
      next = applySettingsToLists(next, [target.listId], { CODE_SIGNING_ALLOWED: "NO" });
      continue;
    }
    const ids = configurationIds(next, target.listId);
    for (const id of ids) {
      const block = locateConfiguration(next, id);
      if (!/CODE_SIGN_STYLE = Automatic;/.test(block.text)) continue;
      if (/CODE_SIGNING_ALLOWED = NO;/.test(block.text)) continue;
      const updated = setSettingsInBlock(block.text, { DEVELOPMENT_TEAM: teamId });
      next = next.slice(0, block.lineStart) + updated + next.slice(block.stop);
    }
  }
  return next;
}

function readProject(projectPath) {
  return fs.readFileSync(path.join(projectPath, "project.pbxproj"), "utf8");
}

function writeProject(projectPath, text) {
  fs.writeFileSync(path.join(projectPath, "project.pbxproj"), text);
}

function applyArchiveSigning(iosDir, mode, teamId) {
  const appProject = path.join(iosDir, "PaceTasks.xcodeproj");
  const podsProject = path.join(iosDir, "Pods", "Pods.xcodeproj");
  if (!fs.existsSync(appProject)) throw new Error(`Missing ${appProject}`);
  if (!fs.existsSync(podsProject)) throw new Error(`Missing ${podsProject}. prebuild did not install pods.`);
  writeProject(appProject, applyAppSigning(readProject(appProject), mode, teamId));
  writeProject(podsProject, applyPodSigning(readProject(podsProject), mode, teamId));
  return { appProject, podsProject, targets: APP_TARGETS };
}

if (require.main === module) {
  try {
    const [command, ...args] = process.argv.slice(2);
    if (command === "print") {
      const [mode, teamId] = args;
      process.stdout.write(formatSigningSettings(mode, teamId));
    } else if (command === "apply") {
      const [iosDir, mode, teamId] = args;
      const result = applyArchiveSigning(iosDir, mode, teamId);
      console.error(`[signing] ${mode} settings on ${result.targets.join(" and ")}`);
    } else {
      throw new Error("usage: node scripts/signingXcconfig.js print|apply ...");
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = {
  APP_TARGETS,
  appStoreTargetSettings,
  unsignedTargetSettings,
  targetSettings,
  formatSigningSettings,
  applyAppSigning,
  applyPodSigning,
  applyArchiveSigning,
  listNativeTargets,
};
