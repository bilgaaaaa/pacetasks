const appConfig = require("../app.config");

describe("IOS_BUILD_NUMBER", () => {
  const previous = process.env.IOS_BUILD_NUMBER;
  const previousEas = process.env.EAS_BUILD;

  afterEach(() => {
    if (previous === undefined) delete process.env.IOS_BUILD_NUMBER;
    else process.env.IOS_BUILD_NUMBER = previous;
    if (previousEas === undefined) delete process.env.EAS_BUILD;
    else process.env.EAS_BUILD = previousEas;
  });

  it("leaves a normal config alone, so an EAS build keeps its remote number", () => {
    delete process.env.IOS_BUILD_NUMBER;
    delete process.env.EAS_BUILD;
    const config = { ios: { bundleIdentifier: "com.pacetasks.app" } };
    expect(appConfig({ config }).ios.buildNumber).toBeUndefined();
    expect(config.ios.buildNumber).toBeUndefined();
  });

  it("copies a store build number into the iOS config before prebuild", () => {
    process.env.IOS_BUILD_NUMBER = "42";
    const config = appConfig({ config: { ios: { bundleIdentifier: "com.pacetasks.app" } } });
    expect(config.ios).toMatchObject({ bundleIdentifier: "com.pacetasks.app", buildNumber: "42" });
  });

  it("refuses a build number App Store Connect would reject", () => {
    expect(() => appConfig.applyIosBuildNumber({ ios: {} }, "2026-12-02")).toThrow(/IOS_BUILD_NUMBER/);
  });
});

describe("WEB_BASE_URL", () => {
  const previous = process.env.WEB_BASE_URL;

  afterEach(() => {
    if (previous === undefined) delete process.env.WEB_BASE_URL;
    else process.env.WEB_BASE_URL = previous;
  });

  it("leaves the web export at the root when unset", () => {
    delete process.env.WEB_BASE_URL;
    const config = appConfig({ config: { experiments: { tsconfigPaths: true } } });
    expect(config.experiments).toEqual({ tsconfigPaths: true });
  });

  it("serves the web export from the website's demo path, keeping other experiments", () => {
    process.env.WEB_BASE_URL = "/PaceTasksWebsite/demo";
    const config = appConfig({ config: { experiments: { tsconfigPaths: true } } });
    expect(config.experiments).toEqual({ tsconfigPaths: true, baseUrl: "/PaceTasksWebsite/demo" });
  });
});
