import { TaskTiming } from "./types";
import { localized, msg } from "../i18n";

// The words for a task's timing preference, shown on a task's row and picked in the add sheet.
export const TIMING_LABELS: Record<TaskTiming, string> = localized({
  before_work: msg("Before work"),
  anytime: msg("Anytime"),
  after_work: msg("After work"),
});
