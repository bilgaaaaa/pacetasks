// The next TestFlight build number. EAS keeps its own counter and is not
// consulted here; App Store Connect rejects an upload that is not higher than
// the newest build of the same marketing version, so this asks Apple.
const crypto = require("crypto");
const fs = require("fs");

const ASC_HOST = "api.appstoreconnect.apple.com";
const MAX_BUILD_PAGES = 10;

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

// One to three dot-separated integers, which is the shape App Store Connect accepts.
function parseBuildNumber(version) {
  const parts = String(version).trim().split(".");
  if (parts.length < 1 || parts.length > 3) return null;
  const numbers = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const value = Number(part);
    if (!Number.isSafeInteger(value)) return null;
    numbers.push(value);
  }
  return numbers;
}

function compareBuildNumbers(a, b) {
  const left = parseBuildNumber(a) ?? [0];
  const right = parseBuildNumber(b) ?? [0];
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return 0;
}

// One above the highest build Apple already has. An empty list starts at 1.
function nextIosBuildNumber(versions) {
  let best = [0];
  for (const version of versions) {
    const parsed = parseBuildNumber(version);
    if (!parsed) continue;
    if (compareBuildNumbers(parsed.join("."), best.join(".")) > 0) best = parsed;
  }
  const next = best.slice();
  next[next.length - 1] += 1;
  return next.join(".");
}

function readMarketingVersion(appJson) {
  const version = appJson?.expo?.version;
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error("app.json expo.version must be a major.minor.patch version");
  }
  return version;
}

function readAscAppId(easJson) {
  const appId = easJson?.submit?.production?.ios?.ascAppId;
  if (typeof appId !== "string" || !/^\d+$/.test(appId)) {
    throw new Error("eas.json submit.production.ios.ascAppId is missing");
  }
  return appId;
}

// GitHub's secret field keeps a pasted .p8 as real lines, but a one-line paste
// stores the newlines as the two characters \ and n. Accept either.
function normalizePrivateKey(value) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("APP_STORE_CONNECT_PRIVATE_KEY is empty");
  }
  let key = value.replace(/\r\n/g, "\n").trim();
  if (!key.includes("\n")) key = key.replace(/\\n/g, "\n");
  if (!key.includes("BEGIN PRIVATE KEY")) {
    throw new Error("APP_STORE_CONNECT_PRIVATE_KEY is not a PEM private key");
  }
  return key.endsWith("\n") ? key : `${key}\n`;
}

function writeNormalizedPrivateKey(value, destination) {
  fs.writeFileSync(destination, normalizePrivateKey(value), { mode: 0o600 });
}

function createAscToken({ keyId, issuerId, privateKey, nowSeconds = Math.floor(Date.now() / 1000) }) {
  const header = base64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      iss: issuerId,
      iat: nowSeconds - 60,
      exp: nowSeconds + 10 * 60,
      aud: "appstoreconnect-v1",
    })
  );
  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign({ key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${signingInput}.${base64url(signature)}`;
}

function assertAscUrl(url) {
  const parsed = new URL(String(url));
  if (parsed.protocol !== "https:" || parsed.hostname !== ASC_HOST) {
    throw new Error("Refusing to follow a non-App Store Connect URL");
  }
}

async function getJson(url, token, fetchImpl) {
  const href = String(url);
  assertAscUrl(href);
  const response = await fetchImpl(href, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const text = await response.text();
  let body = {};
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = {};
    }
  }
  if (!response.ok) {
    const detail = Array.isArray(body.errors)
      ? body.errors.map((error) => error.detail || error.title).filter(Boolean).join("; ")
      : "";
    throw new Error(`App Store Connect API ${response.status}${detail ? `: ${detail}` : ""}`);
  }
  return body;
}

// Every build of this marketing version, including ones still processing, so the
// next number cannot collide with a build Apple already accepted.
async function listAscBuildVersions({ appId, marketingVersion, token, fetchImpl = fetch }) {
  const trainsUrl = new URL(`https://${ASC_HOST}/v1/preReleaseVersions`);
  trainsUrl.searchParams.set("filter[app]", appId);
  trainsUrl.searchParams.set("filter[version]", marketingVersion);
  trainsUrl.searchParams.set("limit", "5");
  const trains = await getJson(trainsUrl, token, fetchImpl);
  const versions = [];
  for (const train of trains.data ?? []) {
    let url = new URL(`https://${ASC_HOST}/v1/preReleaseVersions/${train.id}/builds`);
    url.searchParams.set("fields[builds]", "version");
    url.searchParams.set("limit", "200");
    for (let page = 0; page < MAX_BUILD_PAGES && url; page += 1) {
      const body = await getJson(url, token, fetchImpl);
      for (const build of body.data ?? []) {
        if (build.attributes?.version) versions.push(String(build.attributes.version));
      }
      if (!body.links?.next) {
        url = null;
      } else if (page === MAX_BUILD_PAGES - 1) {
        throw new Error("App Store Connect returned too many builds to choose a number safely");
      } else {
        url = new URL(body.links.next);
      }
    }
  }
  return versions;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is empty`);
  return value;
}

async function main() {
  if (process.argv[2] === "--write-key") {
    const destination = process.argv[3];
    if (!destination) throw new Error("usage: node scripts/iosBuildNumber.js --write-key <path>");
    writeNormalizedPrivateKey(requiredEnv("APP_STORE_CONNECT_PRIVATE_KEY"), destination);
    return;
  }
  const privateKey = normalizePrivateKey(requiredEnv("APP_STORE_CONNECT_PRIVATE_KEY"));
  const marketingVersion = readMarketingVersion(readJson("app.json"));
  const appId = readAscAppId(readJson("eas.json"));
  const token = createAscToken({
    keyId: requiredEnv("APP_STORE_CONNECT_KEY_ID"),
    issuerId: requiredEnv("APP_STORE_CONNECT_ISSUER_ID"),
    privateKey,
  });
  const versions = await listAscBuildVersions({ appId, marketingVersion, token });
  const next = nextIosBuildNumber(versions);
  console.error(
    `[iosBuildNumber] ${marketingVersion} already has ${versions.length} build(s) in App Store Connect; next is ${next}`
  );
  process.stdout.write(`${next}\n`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = {
  parseBuildNumber,
  compareBuildNumbers,
  nextIosBuildNumber,
  readMarketingVersion,
  readAscAppId,
  normalizePrivateKey,
  writeNormalizedPrivateKey,
  createAscToken,
  listAscBuildVersions,
};
