import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { toLocalDateKey } from "@domain/dates";
import { UNPARK_PATCH, UNPLAN_PATCH } from "@domain/taskPatch";
import { planDayStart } from "../lib/dayStart";
import { loadDayStartRunDay, saveDayStartRunDay } from "../lib/dayStartStorage";
import { TaskChange } from "../lib/types";
import { useTasks } from "./useTasks";

// Starts each new local day: planned tasks left unfinished go back to To do and
// parked tasks whose day has come return, in one update, once per day (on launch
// and when the app comes back on a new day). Exposes how many went back, for
// Today's one-line notice.
export function useDayStart(): { returnedCount: number; dismiss(): void } {
  const { tasks, loading, error, updateMany } = useTasks();
  // A failed first load leaves an empty list that is not "nothing to return": wait for a real one.
  const tasksReady = !loading && (tasks.length > 0 || !error);
  const [todayKey, setTodayKey] = useState(() => toLocalDateKey(new Date()));
  const [returnedCount, setReturnedCount] = useState(0);
  // The day this hook already started (or is starting), so a second trigger while
  // the first is still saving never returns the same tasks twice.
  const startedDay = useRef<string | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setTodayKey(toLocalDateKey(new Date()));
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Waits for the first load, or an empty list would be taken as "nothing to return" for the whole day.
    if (!tasksReady || startedDay.current === todayKey) return;
    startedDay.current = todayKey;
    (async () => {
      const plan = planDayStart(tasksRef.current, todayKey, await loadDayStartRunDay());
      if (!plan.shouldRun) return;
      const changes: TaskChange[] = [
        ...plan.unplan.map((taskId) => ({ taskId, patch: UNPLAN_PATCH })),
        ...plan.unpark.map((taskId) => ({ taskId, patch: UNPARK_PATCH })),
      ];
      // A failed save is reported by useTasks; the day is not remembered, so the next launch tries again.
      if (changes.length > 0 && !(await updateMany(changes))) {
        console.warn("[useDayStart] could not return yesterday's tasks", todayKey);
        return;
      }
      await saveDayStartRunDay(todayKey);
      console.log("[useDayStart] day started", todayKey, { unplanned: plan.unplan.length, unparked: plan.unpark.length });
      if (mounted.current) setReturnedCount(plan.unplan.length);
    })();
  }, [tasksReady, todayKey, updateMany]);

  const dismiss = useCallback(() => setReturnedCount(0), []);

  return { returnedCount, dismiss };
}
