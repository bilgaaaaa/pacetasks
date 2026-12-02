// Extends app.json. On EAS build servers it stops the build at its first step when
// the app could not reach Supabase, instead of shipping a build that fails on every request.
// IOS_BUILD_NUMBER is set by the GitHub macOS TestFlight workflow. EAS is not there
// to increment the number, and prebuild copies this value into the app and the widget.
const REQUIRED_BUILD_ENV = ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY"];

function assertBuildEnv(env) {
  const missing = REQUIRED_BUILD_ENV.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(
      `[app.config] Missing ${missing.join(", ")} for this EAS build. ` +
        `Add them with: eas env:create --environment ${env.EAS_BUILD_PROFILE ?? "<profile>"} --name <NAME> --value <VALUE> --visibility plaintext`
    );
  }
  // Demo mode replaces Supabase with an in-memory backend; it must never reach a phone build.
  if (env.EXPO_PUBLIC_DEMO_MODE === "1") {
    throw new Error("[app.config] EXPO_PUBLIC_DEMO_MODE=1 is set for an EAS build; remove it from the EAS environment.");
  }
  console.log(`[app.config] Supabase settings found for the "${env.EAS_BUILD_PROFILE}" build.`);
}

// A CFBundleVersion is one to three dot-separated integers. Anything else is
// rejected at upload, so fail while the config is still being read.
function applyIosBuildNumber(config, buildNumber) {
  if (!buildNumber) return config;
  if (!/^\d+(\.\d+){0,2}$/.test(String(buildNumber))) {
    throw new Error(
      `[app.config] IOS_BUILD_NUMBER must be one to three integers separated by dots, so App Store Connect will accept it`
    );
  }
  config.ios = { ...config.ios, buildNumber: String(buildNumber) };
  return config;
}

module.exports = ({ config }) => {
  if (process.env.EAS_BUILD === "true") assertBuildEnv(process.env);
  const withBuildNumber = applyIosBuildNumber(config, process.env.IOS_BUILD_NUMBER);
  // WEB_BASE_URL serves the web export from a subpath: bilgaaaaa/PaceTasksWebsite builds the
  // demo for its /demo/ path. Native builds and local runs leave it unset.
  const baseUrl = process.env.WEB_BASE_URL;
  if (!baseUrl) return withBuildNumber;
  return { ...withBuildNumber, experiments: { ...withBuildNumber.experiments, baseUrl } };
};

module.exports.applyIosBuildNumber = applyIosBuildNumber;
