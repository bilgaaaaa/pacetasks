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

if (require.main === module) {
  const root = process.argv[2];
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

module.exports = { useProductionPushEntitlement, entitlementsFiles, applyProductionPush };
