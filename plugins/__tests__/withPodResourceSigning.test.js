const { addPodResourceSigning } = require("../withPodResourceSigning");

const PODFILE = `target 'PaceTasks' do
  use_expo_modules!
end

post_install do |installer|
  react_native_post_install(installer, config[:reactNativePath])
end
`;

describe("withPodResourceSigning", () => {
  it("turns signing off for pod resource bundles inside the existing post_install", () => {
    const updated = addPodResourceSigning(PODFILE);
    expect(updated).toContain("product_type == \"com.apple.product-type.bundle\"");
    expect(updated).toContain('build_settings["CODE_SIGNING_ALLOWED"] = "NO"');
    expect(updated.indexOf("\n  pace_disable_pod_resource_signing(installer)")).toBeGreaterThan(
      updated.indexOf("post_install do |installer|")
    );
    expect(addPodResourceSigning(updated)).toBe(updated);
  });
});
