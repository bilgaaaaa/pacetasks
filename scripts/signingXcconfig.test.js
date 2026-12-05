const fs = require("fs");
const path = require("path");
const {
  applyAppSigning,
  applyPodSigning,
  appStoreTargetSettings,
  formatSigningSettings,
  listNativeTargets,
  unsignedTargetSettings,
} = require("./signingXcconfig");

const FIXTURE = path.join(__dirname, "../plugins/__tests__/fixtures/project.pbxproj");

function widgetProject(base) {
  return (
    base.replace(
      "/* End PBXNativeTarget section */",
      `\t\tWL0000000000000000000001 /* DeskfocusWidget */ = {
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = WL0000000000000000000002 /* Build configuration list for PBXNativeTarget "DeskfocusWidget" */;
\t\t\tname = DeskfocusWidget;
\t\t\tproductType = "com.apple.product-type.app-extension";
\t\t};
/* End PBXNativeTarget section */`
    ) +
    `
\t\tWL0000000000000000000002 /* Build configuration list for PBXNativeTarget "DeskfocusWidget" */ = {
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\tWD0000000000000000000001 /* Debug */,
\t\t\t\tWR0000000000000000000001 /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationName = Release;
\t\t};
\t\tWD0000000000000000000001 /* Debug */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
\t\t\t\tPRODUCT_NAME = DeskfocusWidget;
\t\t\t\t"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "iPhone Developer";
\t\t\t};
\t\t\tname = Debug;
\t\t};
\t\tWR0000000000000000000001 /* Release */ = {
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {
\t\t\t\tPRODUCT_NAME = DeskfocusWidget;
\t\t\t\t"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "iPhone Developer";
\t\t\t};
\t\t\tname = Release;
\t\t};
`
  );
}

const PODS = `
/* Begin PBXNativeTarget section */
		B10000000000000000000001 /* EXConstants */ = {
			isa = PBXNativeTarget;
			buildConfigurationList = B20000000000000000000001 /* Build configuration list for PBXNativeTarget "EXConstants" */;
			name = EXConstants;
			productType = "com.apple.product-type.bundle";
		};
		F10000000000000000000001 /* ExpoHaptics */ = {
			isa = PBXNativeTarget;
			buildConfigurationList = F20000000000000000000001 /* Build configuration list for PBXNativeTarget "ExpoHaptics" */;
			name = ExpoHaptics;
			productType = "com.apple.product-type.framework";
		};
/* End PBXNativeTarget section */
		B20000000000000000000001 /* Build configuration list for PBXNativeTarget "EXConstants" */ = {
			isa = XCConfigurationList;
			buildConfigurations = (
				B30000000000000000000001 /* Debug */,
			);
		};
		B30000000000000000000001 /* Debug */ = {
			isa = XCBuildConfiguration;
			buildSettings = {
				CODE_SIGN_STYLE = Automatic;
				PRODUCT_NAME = EXConstants;
			};
			name = Debug;
		};
		F20000000000000000000001 /* Build configuration list for PBXNativeTarget "ExpoHaptics" */ = {
			isa = XCConfigurationList;
			buildConfigurations = (
				F30000000000000000000001 /* Debug */,
			);
		};
		F30000000000000000000001 /* Debug */ = {
			isa = XCBuildConfiguration;
			buildSettings = {
				CODE_SIGN_STYLE = Automatic;
				PRODUCT_NAME = ExpoHaptics;
			};
			name = Debug;
		};
`;

describe("archive signing settings", () => {
  it("does not pin Apple Distribution, and leaves the identity for automatic signing", () => {
    const settings = appStoreTargetSettings("835R3WR9AL");
    expect(settings.CODE_SIGN_STYLE).toBe("Automatic");
    expect(settings.DEVELOPMENT_TEAM).toBe("835R3WR9AL");
    expect(settings.CODE_SIGNING_ALLOWED).toBe("YES");
    expect(settings.CODE_SIGNING_REQUIRED).toBe("YES");
    expect(settings).not.toHaveProperty("CODE_SIGN_IDENTITY");
    expect(settings).not.toHaveProperty("CODE_SIGN_IDENTITY[sdk=iphoneos*]");
    expect(settings.PROVISIONING_PROFILE_SPECIFIER).toBe("");
    expect(JSON.stringify(settings)).not.toContain("Apple Distribution");
    expect(formatSigningSettings("app-store", "835R3WR9AL")).not.toMatch(/^CODE_SIGN_IDENTITY/m);
  });

  it("keeps an unsigned archive on an ad-hoc identity", () => {
    expect(unsignedTargetSettings()).toMatchObject({
      CODE_SIGN_STYLE: "Manual",
      CODE_SIGN_IDENTITY: "-",
      "CODE_SIGN_IDENTITY[sdk=iphoneos*]": "-",
      DEVELOPMENT_TEAM: "",
      CODE_SIGNING_REQUIRED: "NO",
    });
  });

  it("writes the upload settings onto the app and the widget, not the project-wide configs", () => {
    const project = widgetProject(fs.readFileSync(FIXTURE, "utf8"));
    const updated = applyAppSigning(project, "app-store", "835R3WR9AL");
    expect(listNativeTargets(updated).map((target) => target.name)).toEqual(
      expect.arrayContaining(["PaceTasks", "DeskfocusWidget"])
    );
    const widgetRelease = updated.slice(updated.indexOf("WR0000000000000000000001 /* Release */ = {"));
    expect(widgetRelease.slice(0, 600)).toContain("DEVELOPMENT_TEAM = 835R3WR9AL;");
    expect(widgetRelease.slice(0, 600)).toContain("CODE_SIGN_STYLE = Automatic;");
    expect(widgetRelease.slice(0, 700)).toContain('"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "iPhone Developer";');
    expect(widgetRelease.slice(0, 700)).not.toContain("Apple Distribution");
    const projectRelease = updated.slice(updated.indexOf("83CBBA211A601CBA00E9B192 /* Release */"));
    expect(projectRelease.slice(0, 400)).not.toContain("DEVELOPMENT_TEAM");
  });

  it("turns pod resource bundles off and does not give other pods an identity", () => {
    const updated = applyPodSigning(PODS, "app-store", "835R3WR9AL");
    const bundle = updated.slice(updated.indexOf("B30000000000000000000001 /* Debug */ = {"));
    expect(bundle.slice(0, 400)).toContain("CODE_SIGNING_ALLOWED = NO;");
    expect(bundle.slice(0, 400)).not.toContain("Apple Distribution");
    const framework = updated.slice(updated.indexOf("F30000000000000000000001 /* Debug */ = {"));
    expect(framework.slice(0, 450)).toContain("DEVELOPMENT_TEAM = 835R3WR9AL;");
    expect(framework.slice(0, 450)).not.toContain("CODE_SIGN_IDENTITY");
    const unsigned = applyPodSigning(PODS, "unsigned");
    const unsignedFramework = unsigned.slice(unsigned.indexOf("F30000000000000000000001 /* Debug */ = {"));
    expect(unsignedFramework.slice(0, 450)).toContain("CODE_SIGNING_ALLOWED = NO;");
  });
});
