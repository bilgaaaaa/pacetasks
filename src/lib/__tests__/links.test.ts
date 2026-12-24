import { PRIVACY_POLICY_URL, SITE_URL, SUPPORT_URL, TERMS_URL } from "../links";

describe("public page links", () => {
  it("points privacy, support and terms at the same site", () => {
    expect(PRIVACY_POLICY_URL).toBe(`${SITE_URL}/privacy.html`);
    expect(SUPPORT_URL).toBe(`${SITE_URL}/support.html`);
    expect(TERMS_URL).toBe(`${SITE_URL}/terms.html`);
  });
});
