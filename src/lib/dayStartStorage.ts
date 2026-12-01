import { createDismissedDayStore } from "./dismissedDayStorage";

// The last day the app returned unfinished planned tasks to To do, so a new day's
// start runs once per day on this phone however often the app is opened.
const store = createDismissedDayStore("pacetasks.dayStart.v1", "dayStartStorage");

export const loadDayStartRunDay = store.load;
export const saveDayStartRunDay = store.save;
export const clearDayStartRunDay = store.clear;
