// PaceTasks is iPhone-only. @bacons/apple-targets still marks the DeskFocus
// widget as iPhone and iPad, and App Store Connect rejects that combination.
// That plugin writes the project in its own mod, which runs after `dangerous`,
// so the correction waits until `finalized`, when the project file is on disk.
const fs = require("fs");
const path = require("path");
const { withMod } = require("expo/config-plugins");
const { applyIphoneOnlyDeviceFamily } = require("../scripts/prepareIosArchive");

function restrictProjectToIphone(projectRoot) {
  const projects = fs.readdirSync(projectRoot).filter((name) => name.endsWith(".xcodeproj"));
  const changed = [];
  for (const name of projects) {
    const file = path.join(projectRoot, name, "project.pbxproj");
    const original = fs.readFileSync(file, "utf8");
    const next = applyIphoneOnlyDeviceFamily(original);
    if (next !== original) {
      fs.writeFileSync(file, next);
      changed.push(file);
    }
  }
  return changed;
}

function withIphoneOnlyTargets(config) {
  if (config.ios?.supportsTablet !== false) return config;
  return withMod(config, {
    platform: "ios",
    mod: "finalized",
    action(modConfig) {
      const changed = restrictProjectToIphone(modConfig.modRequest.platformProjectRoot);
      if (changed.length > 0) console.log("[withIphoneOnlyTargets] widget target is iPhone only");
      return modConfig;
    },
  });
}

module.exports = withIphoneOnlyTargets;
module.exports.restrictProjectToIphone = restrictProjectToIphone;
