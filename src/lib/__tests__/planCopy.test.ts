import { setLanguage } from "../../i18n";
import { tr } from "../../i18n/tr";
import { planDayHeading } from "../planCopy";

afterEach(() => setLanguage("en"));

describe("planDayHeading", () => {
  it("names today and tomorrow, then just the day", () => {
    expect(planDayHeading("2026-12-01", "2026-12-01")).toBe("Today · Tue 1 Dec");
    expect(planDayHeading("2026-12-02", "2026-12-01")).toBe("Tomorrow · Wed 2 Dec");
    expect(planDayHeading("2026-12-04", "2026-12-01")).toBe("Fri 4 Dec");
  });

  it("reads in Italian and has Turkish", () => {
    setLanguage("it");
    expect(planDayHeading("2026-12-02", "2026-12-01")).toBe("Domani · Mer 2 Dic");
    expect(tr["Tomorrow · {0}"]).toBe("Yarın · {0}");
  });
});
