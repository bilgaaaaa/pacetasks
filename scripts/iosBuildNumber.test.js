const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  compareBuildNumbers,
  createAscToken,
  listAscBuildVersions,
  nextIosBuildNumber,
  normalizePrivateKey,
  readAscAppId,
  readMarketingVersion,
  writeNormalizedPrivateKey,
} = require("./iosBuildNumber");

function jsonResponse(body, status = 200) {
  return { ok: status < 400, status, text: async () => JSON.stringify(body) };
}

describe("nextIosBuildNumber", () => {
  it("starts at 1 when App Store Connect has no builds", () => {
    expect(nextIosBuildNumber([])).toBe("1");
    expect(nextIosBuildNumber(["0", "nope"])).toBe("1");
  });

  it("counts integers the way Apple does, so 10 is above 9 and 1.10 is above 1.9", () => {
    expect(nextIosBuildNumber(["1", "2", "10"])).toBe("11");
    expect(nextIosBuildNumber(["1.9", "1.10"])).toBe("1.11");
    expect(compareBuildNumbers("1", "1.0.0")).toBe(0);
    expect(compareBuildNumbers("9", "1.2")).toBe(1);
  });
});

describe("version sources", () => {
  it("reads the marketing version and the App Store Connect app id this repo ships", () => {
    const appJson = JSON.parse(fs.readFileSync("app.json", "utf8"));
    const easJson = JSON.parse(fs.readFileSync("eas.json", "utf8"));
    expect(readMarketingVersion(appJson)).toMatch(/^\d+\.\d+\.\d+$/);
    expect(readAscAppId(easJson)).toBe("6828773431");
  });

  it("refuses a version or an app id Apple would not accept", () => {
    expect(() => readMarketingVersion({ expo: { version: "1" } })).toThrow(/app.json/);
    expect(() => readAscAppId({ submit: {} })).toThrow(/ascAppId/);
  });
});

describe("App Store Connect API", () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" });

  it("signs a short-lived token the API will accept", () => {
    const token = createAscToken({
      keyId: "KEY1234567",
      issuerId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      privateKey: pem,
      nowSeconds: 1_700_000_000,
    });
    const [headerPart, payloadPart, signaturePart] = token.split(".");
    expect(JSON.parse(Buffer.from(headerPart, "base64url").toString())).toMatchObject({
      alg: "ES256",
      kid: "KEY1234567",
    });
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString());
    expect(payload.aud).toBe("appstoreconnect-v1");
    expect(payload.exp - payload.iat).toBeLessThanOrEqual(20 * 60);
    const verifier = crypto.createVerify("SHA256");
    verifier.update(`${headerPart}.${payloadPart}`);
    verifier.end();
    expect(
      verifier.verify({ key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signaturePart, "base64url"))
    ).toBe(true);
  });

  it("keeps a one-line secret usable as a PEM file", () => {
    const oneLine = "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----";
    expect(normalizePrivateKey(oneLine)).toBe("-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n");
    expect(normalizePrivateKey(pem)).toBe(pem.endsWith("\n") ? pem : `${pem}\n`);
    const destination = path.join(os.tmpdir(), `auth-key-${process.pid}.p8`);
    writeNormalizedPrivateKey(oneLine, destination);
    expect(fs.readFileSync(destination, "utf8")).toContain("BEGIN PRIVATE KEY");
    fs.unlinkSync(destination);
    expect(() => normalizePrivateKey("not a key")).toThrow(/PEM/);
  });

  it("pages every build of the version", async () => {
    const fetchImpl = jest.fn(async (url) => {
      const parsed = new URL(url);
      if (parsed.pathname === "/v1/preReleaseVersions") {
        return jsonResponse({ data: [{ id: "train-1" }] });
      }
      if (!parsed.searchParams.get("cursor")) {
        return jsonResponse({
          data: [{ attributes: { version: "2" } }],
          links: { next: "https://api.appstoreconnect.apple.com/v1/preReleaseVersions/train-1/builds?cursor=2" },
        });
      }
      return jsonResponse({ data: [{ attributes: { version: "10" } }] });
    });
    const versions = await listAscBuildVersions({
      appId: "6828773431",
      marketingVersion: "1.0.0",
      token: "token",
      fetchImpl,
    });
    expect(versions).toEqual(["2", "10"]);
    expect(nextIosBuildNumber(versions)).toBe("11");
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe("Bearer token");
    expect(fetchImpl.mock.calls[0][0]).toContain("filter%5Bversion%5D=1.0.0");
  });

  it("refuses a link that leaves App Store Connect", async () => {
    const fetchImpl = jest.fn(async (url) => {
      if (new URL(url).pathname === "/v1/preReleaseVersions") return jsonResponse({ data: [{ id: "train-1" }] });
      return jsonResponse({ data: [], links: { next: "https://evil.example/steal" } });
    });
    await expect(
      listAscBuildVersions({ appId: "1", marketingVersion: "1.0.0", token: "token", fetchImpl })
    ).rejects.toThrow(/non-App Store Connect/);
  });

  it("reports an API failure without the token", async () => {
    const fetchImpl = async () => jsonResponse({ errors: [{ detail: "not authorized" }] }, 401);
    await expect(
      listAscBuildVersions({ appId: "1", marketingVersion: "1.0.0", token: "super-secret-token", fetchImpl })
    ).rejects.toThrow(/401: not authorized/);
  });

  it("starts at 1 when the version has never been uploaded", async () => {
    const fetchImpl = async () => jsonResponse({ data: [] });
    await expect(
      listAscBuildVersions({ appId: "1", marketingVersion: "1.0.0", token: "token", fetchImpl })
    ).resolves.toEqual([]);
  });
});
