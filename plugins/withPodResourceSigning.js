// Pod resource bundles (EXConstants, privacy bundles, and the rest) are not
// real apps. Signing them conflicts with automatic signing once an identity is
// set for the archive, and they do not need a profile of their own.
const { withPodfile } = require("@expo/config-plugins");

const MARKER = "pace_disable_pod_resource_signing";

const METHOD = `def ${MARKER}(installer)
  installer.pods_project.targets.each do |target|
    next unless target.respond_to?(:product_type) && target.product_type == "com.apple.product-type.bundle"
    target.build_configurations.each do |config|
      config.build_settings["CODE_SIGNING_ALLOWED"] = "NO"
    end
  end
end
`;

function addPodResourceSigning(podfile) {
  if (podfile.includes(MARKER)) return podfile;
  let next = `${METHOD}\n${podfile}`;
  if (next.includes("post_install do |installer|")) {
    next = next.replace(
      "post_install do |installer|",
      `post_install do |installer|\n  ${MARKER}(installer)`
    );
  } else {
    next += `\npost_install do |installer|\n  ${MARKER}(installer)\nend\n`;
  }
  return next;
}

function withPodResourceSigning(config) {
  return withPodfile(config, (mod) => {
    mod.modResults.contents = addPodResourceSigning(mod.modResults.contents);
    return mod;
  });
}

module.exports = withPodResourceSigning;
module.exports.addPodResourceSigning = addPodResourceSigning;
