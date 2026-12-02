const fs = require("fs");
const os = require("os");
const path = require("path");
const { restrictProjectToIphone } = require("../withIphoneOnlyTargets");

describe("withIphoneOnlyTargets", () => {
  it("narrows an embedded target to iPhone and leaves an iPhone target alone", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "pace-iphone-"));
    const project = path.join(root, "PaceTasks.xcodeproj");
    fs.mkdirSync(project);
    fs.writeFileSync(
      path.join(project, "project.pbxproj"),
      'TARGETED_DEVICE_FAMILY = 1;\nTARGETED_DEVICE_FAMILY = "1,2";\n'
    );
    expect(restrictProjectToIphone(root)).toEqual([path.join(project, "project.pbxproj")]);
    const written = fs.readFileSync(path.join(project, "project.pbxproj"), "utf8");
    expect(written).not.toContain('"1,2"');
    expect(written.match(/TARGETED_DEVICE_FAMILY = 1;/g)).toHaveLength(2);
    expect(restrictProjectToIphone(root)).toEqual([]);
  });
});
