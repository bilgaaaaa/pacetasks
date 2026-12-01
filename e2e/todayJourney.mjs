import { runJourney } from "./harness.mjs";

// One simulated day in PaceTasks across its three tabs: Today opens on the
// planned day, a task is added in To do and put on Today, then finished; a task
// moves to tomorrow in Plan; the Profile and Settings windows open from the
// header; Brain Dump hears three languages, and "What now?" picks a task.
// Elements are found by the same labels and wording a person (or VoiceOver) meets.
// Tabs stay mounted once opened and hidden from assistive tech while in the background, so
// anything a hidden tab also has (the header, the add bar) is found by its role, which skips them.

const TODO_TASK_TITLE = "Buy dog food";
const MOVED_TASK_TITLE = "Reply to Marco";
// Tomorrow in the harness's fixed day (Monday 12 October 2026).
const TOMORROW = { pickerLabel: /^Tue 13 /, heading: "Tomorrow · Tue 13 Oct" };
const BRAIN_DUMP_TEXT = "Tomorrow call the vet, domani comprare il pane, cuma günü faturayı öde";

const passed = await runJourney("today-journey", async ({ page, baseUrl, step, snapshot }) => {
  const button = (name) => page.getByRole("button", { name, exact: typeof name === "string" });
  const heading = (name) => page.getByRole("heading", { name, exact: true });
  const openTab = (label) => page.getByRole("tab", { name: label, exact: true }).click();

  await step("Today opens on the planned day, by part of the day", async () => {
    await page.goto(baseUrl);
    await page.getByText("Good morning").waitFor();
    await page.getByText("Morning", { exact: true }).waitFor();
    await page.getByText("Any time", { exact: true }).waitFor();
    await page.getByText("What now?").waitFor();
  });

  await step("To do lists what is not on a day yet", async () => {
    await openTab("TO DO");
    await heading("This week").waitFor();
    await heading("No deadline").waitFor();
  });

  await step("A task added in To do waits there", async () => {
    await button("Add a task").click();
    await page.getByPlaceholder("What needs doing?").fill(TODO_TASK_TITLE);
    await page.getByText(`Add “${TODO_TASK_TITLE}”`).click();
    await page.getByText(`Added “${TODO_TASK_TITLE}”`).waitFor();
    await page.getByLabel("Close", { exact: true }).click();
    await button(`Today: ${TODO_TASK_TITLE}`).waitFor();
  });

  await step("Today puts it on Today, under Any time", async () => {
    await button(`Today: ${TODO_TASK_TITLE}`).click();
    await button(`Today: ${TODO_TASK_TITLE}`).waitFor({ state: "detached" });
    await openTab("TODAY");
    await page.getByLabel(`Complete ${TODO_TASK_TITLE}`).waitFor();
  });

  await step("Finish it", async () => {
    await page.getByLabel(`Complete ${TODO_TASK_TITLE}`).click();
    await page.getByText("Done", { exact: true }).first().click();
    await page.getByLabel(`Complete ${TODO_TASK_TITLE}`).waitFor({ state: "detached" });
  });

  await step("Plan moves a task to tomorrow", async () => {
    await openTab("PLAN");
    await heading(/^Today · /).waitFor();
    await snapshot("Plan");
    await button(new RegExp(`^${MOVED_TASK_TITLE}`)).click();
    await page.getByText("Move to another day").waitFor();
    await snapshot("Move to another day");
    await page.getByLabel(TOMORROW.pickerLabel).click();
    await page.getByText("Move to another day").waitFor({ state: "detached" });
    await heading(TOMORROW.heading).waitFor();
    // Planned for tomorrow, so it has left Today.
    await openTab("TODAY");
    await page.getByLabel(`Complete ${MOVED_TASK_TITLE}`).waitFor({ state: "detached" });
  });

  await step("Profile shows your pace", async () => {
    await button("Profile").click();
    await page.getByText("Your pace").waitFor();
    await page.getByText("Done today").waitFor();
    await snapshot("Profile window");
    await page.getByText("Close", { exact: true }).last().click();
    await page.getByText("Your pace").waitFor({ state: "detached" });
  });

  await step("Settings switches to dark mode", async () => {
    await button("Settings").click();
    await page.getByLabel("Theme", { exact: true }).waitFor();
    await page.getByLabel("Dark", { exact: true }).click();
    await snapshot("Settings window in dark mode");
    await page.getByText("Close", { exact: true }).last().click();
    await page.getByLabel("Theme", { exact: true }).waitFor({ state: "detached" });
  });

  await step("Brain Dump understands three languages", async () => {
    await openTab("TODAY");
    await button("Brain dump: say everything at once").click();
    await page.getByText("BRAIN DUMP").waitFor();
    await page.locator("textarea").fill(BRAIN_DUMP_TEXT);
    await page.getByText("Sort it out").click();
    await page.getByText("Add 3 tasks").waitFor();
    // The Turkish bill gets its day and its category, like the other two.
    await page.getByText("Fri · 5 min · Home").waitFor();
    await snapshot("Brain Dump proposal");
    await page.getByText("Add 3 tasks").click();
    await page.getByText("Done", { exact: true }).last().click();
    await page.getByText("BRAIN DUMP").waitFor({ state: "detached" });
  });

  await step("What now? decides for me", async () => {
    await page.getByText("What now?").click();
    await page.getByText("Decide for me").click();
    await page.getByText("ONE THING").waitFor();
    await snapshot("Decide for me");
    await page.getByLabel("Close").last().click();
    await page.getByText("ONE THING").waitFor({ state: "detached" });
  });
});

process.exit(passed ? 0 : 1);
