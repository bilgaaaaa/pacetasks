import { setLanguage } from "../../i18n";
import { tr } from "../../i18n/tr";
import { somedayBackLabel, TODO_GROUP_TITLES, todoDeadlineLabel } from "../todoCopy";

afterEach(() => setLanguage("en"));

describe("To do wording", () => {
  it("names the three groups in English and Italian", () => {
    expect([TODO_GROUP_TITLES.thisWeek, TODO_GROUP_TITLES.later, TODO_GROUP_TITLES.noDeadline]).toEqual([
      "This week",
      "Later",
      "No deadline",
    ]);
    setLanguage("it");
    expect([TODO_GROUP_TITLES.thisWeek, TODO_GROUP_TITLES.later, TODO_GROUP_TITLES.noDeadline]).toEqual([
      "Questa settimana",
      "Più avanti",
      "Senza scadenza",
    ]);
  });

  it("has the group names in Turkish", () => {
    expect([tr["This week"], tr["Later|deadlines after this week"], tr["No deadline"]]).toEqual(["Bu hafta", "Daha sonra", "Son tarihi yok"]);
  });

  it("says when a parked task comes back", () => {
    expect(somedayBackLabel("2027-01-12")).toBe("back on 12 Jan");
    setLanguage("it");
    expect(somedayBackLabel("2027-01-12")).toBe("torna il 12 Gen");
    expect(tr["back on {0}"]).toBe("{0} tarihinde geri döner");
  });

  it("labels a deadline, and nothing for an undated task", () => {
    expect(todoDeadlineLabel("2026-12-04", "2026-12-01")).toBe("by Fri");
    expect(todoDeadlineLabel(null, "2026-12-01")).toBeNull();
  });
});
