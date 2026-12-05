// A TestFlight binary is rejected when aps-environment is still "development".
// expo-notifications adds that entitlement (local reminders do not need it) and
// leaves it on the development value. EAS rewrites it on its own builders; this
// does the same after prebuild for the GitHub archive.
const fs = require("fs");
const path = require("path");

function useProductionPushEntitlement(plist) {
  return plist.replace(
    /(<key>aps-environment<\/key>\s*<string>)development(<\/string>)/g,
    "$1production$2"
  );
}

function entitlementsFiles(root) {
  const found = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "Pods" || entry.name === "node_modules" || entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".entitlements")) found.push(full);
    }
  }
  walk(root);
  return found.sort();
}

const APP_GROUP = "group.com.pacetasks.app";

// codesign's entitlement XML, and a decoded provisioning profile, are small
// plists. This reads the keys the store check needs and ignores the rest.
function readPlist(xml) {
  const values = {};
  const pattern = /<key>([^<]+)<\/key>\s*(<string>([^<]*)<\/string>|<true\s*\/>|<false\s*\/>|<array>([\s\S]*?)<\/array>)/g;
  let match;
  while ((match = pattern.exec(xml))) {
    const key = match[1];
    if (match[2].startsWith("<true")) values[key] = true;
    else if (match[2].startsWith("<false")) values[key] = false;
    else if (match[4] !== undefined) {
      values[key] = [...match[4].matchAll(/<string>([^<]*)<\/string>/g)].map((found) => found[1]);
    } else values[key] = match[3];
  }
  return values;
}

// Name and kind of an embedded.mobileprovision after `security cms -D`.
function provisioningProfileSummary(plist) {
  const values = readPlist(plist);
  const name = typeof values.Name === "string" ? values.Name : "(no name)";
  let type = "app-store";
  if (values.ProvisionsAllDevices === true) type = "enterprise";
  else if (Array.isArray(values.ProvisionedDevices)) {
    type = values["get-task-allow"] === true ? "development" : "ad-hoc";
  }
  return { name, type };
}

// Every problem with the re-signed app, including a bad widget when the app is
// also bad. The archive is still development-signed; only the exported ipa counts.
function signedStoreProblems({ appName = "PaceTasks", appEntitlements, extensions }) {
  const problems = [];
  const app = readPlist(appEntitlements || "");
  if (!appEntitlements) problems.push(`${appName}: signed entitlements are missing`);
  else {
    if (app["aps-environment"] !== "production") {
      problems.push(`${appName}: aps-environment is ${app["aps-environment"] ?? "missing"}, expected production`);
    }
    if (app["get-task-allow"] === true) problems.push(`${appName}: get-task-allow is true`);
    const groups = app["com.apple.security.application-groups"];
    if (!Array.isArray(groups) || !groups.includes(APP_GROUP)) {
      problems.push(`${appName}: missing App Group ${APP_GROUP}`);
    }
    const signIn = app["com.apple.developer.applesignin"];
    if (!Array.isArray(signIn) || signIn.length === 0) {
      problems.push(`${appName}: missing Sign in with Apple`);
    }
  }
  if (!extensions || extensions.length === 0) problems.push("the exported app has no widget extension");
  for (const extension of extensions || []) {
    const name = extension.name || "widget";
    if (!extension.entitlements) {
      problems.push(`${name}: signed entitlements are missing`);
      continue;
    }
    const entitlements = readPlist(extension.entitlements);
    const groups = entitlements["com.apple.security.application-groups"];
    if (!Array.isArray(groups) || !groups.includes(APP_GROUP)) {
      problems.push(`${name}: missing App Group ${APP_GROUP}`);
    }
    if (entitlements["get-task-allow"] === true) problems.push(`${name}: get-task-allow is true`);
    if (entitlements["aps-environment"] && entitlements["aps-environment"] !== "production") {
      problems.push(`${name}: aps-environment is ${entitlements["aps-environment"]}, expected production`);
    }
  }
  return problems;
}

function applyProductionPush(root) {
  const changed = [];
  for (const file of entitlementsFiles(root)) {
    const original = fs.readFileSync(file, "utf8");
    const next = useProductionPushEntitlement(original);
    if (next !== original) {
      fs.writeFileSync(file, next);
      changed.push(file);
    }
  }
  return changed;
}

function checkSignedDirectory(directory) {
  const appEntitlements = readOptional(path.join(directory, "app.entitlements"));
  const extensionDir = path.join(directory, "extensions");
  const extensions = fs.existsSync(extensionDir)
    ? fs.readdirSync(extensionDir).filter((name) => name.endsWith(".entitlements")).sort().map((name) => ({
        name: name.replace(/\.entitlements$/, ""),
        entitlements: readOptional(path.join(extensionDir, name)),
      }))
    : [];
  for (const profile of ["app.mobileprovision.plist"]) {
    const text = readOptional(path.join(directory, profile));
    if (!text) continue;
    const summary = provisioningProfileSummary(text);
    console.error(`[storeEntitlements] app profile: ${summary.name} (${summary.type})`);
  }
  if (fs.existsSync(extensionDir)) {
    for (const name of fs.readdirSync(extensionDir).filter((entry) => entry.endsWith(".mobileprovision.plist")).sort()) {
      const summary = provisioningProfileSummary(fs.readFileSync(path.join(extensionDir, name), "utf8"));
      console.error(`[storeEntitlements] ${name.replace(/\.mobileprovision\.plist$/, "")} profile: ${summary.name} (${summary.type})`);
    }
  }
  return signedStoreProblems({ appEntitlements, extensions });
}

function readOptional(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

if (require.main === module) {
  const [command, arg] = process.argv.slice(2);
  if (command === "check-signed") {
    if (!arg) {
      console.error("usage: node scripts/storeEntitlements.js check-signed <directory>");
      process.exit(1);
    }
    const problems = checkSignedDirectory(arg);
    for (const problem of problems) console.error(`::error::${problem}`);
    if (problems.length > 0) process.exit(1);
    console.error("[storeEntitlements] signed entitlements are ready for TestFlight");
  } else {
    const root = command;
    if (!root) {
      console.error("usage: node scripts/storeEntitlements.js <ios-directory>");
      process.exit(1);
    }
    const changed = applyProductionPush(root);
    if (changed.length === 0) {
      console.error(`[storeEntitlements] no development aps-environment under ${root}`);
    } else {
      for (const file of changed) console.error(`[storeEntitlements] production push entitlement in ${file}`);
    }
  }
}

module.exports = {
  useProductionPushEntitlement,
  entitlementsFiles,
  applyProductionPush,
  readPlist,
  provisioningProfileSummary,
  signedStoreProblems,
  checkSignedDirectory,
};
