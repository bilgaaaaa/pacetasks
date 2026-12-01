import React, { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, SafeAreaView, SectionList, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { toLocalDateKey } from "@domain/dates";
import { buildPaceModel, hasLearnedPace } from "@domain/pace";
import { DAY_PARTS } from "@domain/task";
import type { DayPart } from "@domain/task";
import { buildTaskHistory, findExactMatch } from "@domain/taskHistory";
import { PARK_PATCH } from "@domain/taskPatch";
import { selectTodayByPart } from "@domain/todayTasks";
import { AddTaskSheet } from "../components/AddTaskSheet";
import { AppHeader } from "../components/AppHeader";
import { BrainDumpSheet } from "../components/BrainDumpSheet";
import { Button } from "../components/Button";
import { CalendarAgenda } from "../components/CalendarAgenda";
import { CaptureBar } from "../components/CaptureBar";
import { DoNowSheet } from "../components/DoNowSheet";
import { EndOfDayCard } from "../components/EndOfDayCard";
import { FocusSessionModal } from "../components/FocusSessionModal";
import { MoveTasksCard } from "../components/MoveTasksCard";
import { OneThingSheet } from "../components/OneThingSheet";
import { PickNextTaskSheet } from "../components/PickNextTaskSheet";
import { TaskItem } from "../components/TaskItem";
import { useBrainDump } from "../hooks/useBrainDump";
import { useCalendarAccess } from "../hooks/useCalendarAccess";
import { useCalendarItems } from "../hooks/useCalendarItems";
import { useDayStart } from "../hooks/useDayStart";
import { useDeskfocusWidget } from "../hooks/useDeskfocusWidget";
import { useDoNow } from "../hooks/useDoNow";
import { useFocusScreen } from "../hooks/useFocusScreen";
import { useHaptics } from "../hooks/useHaptics";
import { useOneThing } from "../hooks/useOneThing";
import { usePro } from "../hooks/usePro";
import { useReminders } from "../hooks/useReminders";
import { useRescue } from "../hooks/useRescue";
import { useSettings } from "../hooks/useSettings";
import { useSheetHandoff } from "../hooks/useSheetHandoff";
import { useTasks } from "../hooks/useTasks";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { splitCalendarByPart } from "../lib/calendarItems";
import { DAY_START_PLAN_LABEL, dayStartLine } from "../lib/dayStartCopy";
import { heroStart, todayLine } from "../lib/heroCopy";
import { rescueSubtitle, rescueSummary } from "../lib/rescueCopy";
import { DEFAULT_SETTINGS } from "../lib/settingsApi";
import { computeStats } from "../lib/stats";
import { selectUsuals } from "../lib/taskRhythm";
import { dayEyebrow, greetingForHour, PART_TITLES, TODAY_EMPTY, totalsLine, WHAT_NOW_LABEL } from "../lib/todayCopy";
import { Task } from "../lib/types";
import { t } from "../i18n";

interface Props {
  userId: string | undefined;
}

type SectionKey = DayPart | "anytime" | "done";

interface ListSection {
  key: SectionKey;
  title: string;
  totalMinutes: number;
  data: Task[];
}

// The Today tab: today's tasks in Morning, Afternoon, Evening and Any time, with
// the day's calendar events in the part they start in (all-day ones on top),
// one short line about the day and one "What now?" button that opens the chooser
// for "Decide for me" and "Fit my time". When a new day sent yesterday's
// unfinished tasks back to To do, one line says so, with a way to plan them.
// Each task can be timed with a range timer or, for fixed-time tasks, the Focus
// session. The add bar plans what is added here for today; Brain Dump sits beside it.
export function TodayScreen({ userId }: Props) {
  const { theme, appearance } = useTheme();
  const styles = useStyles();
  const navigation = useNavigation();
  const { tasks, loading, error, refresh, create, applyCreated, complete, update, updateMany, remove } = useTasks();
  const { settings } = useSettings();
  // An empty list after a failed load is not "no tasks": reminders wait for a real one.
  const tasksReady = !loading && (tasks.length > 0 || !error);
  useReminders(userId, tasks, tasksReady);
  // How long tasks really take this user, from the timers; planning and the widgets count these lengths.
  const paceModel = useMemo(() => buildPaceModel(tasks), [tasks]);
  useDeskfocusWidget(tasks, paceModel, tasksReady, complete);
  const dayStart = useDayStart();
  // One sheet adds and edits. `editing` stays while it slides away, so its heading doesn't flip.
  const [taskSheet, setTaskSheet] = useState<{ open: boolean; editing: Task | null }>({ open: false, editing: null });
  const closeTaskSheet = () => setTaskSheet((sheet) => ({ ...sheet, open: false }));
  const [brainDumpOpen, setBrainDumpOpen] = useState(false);
  const [doNowOpen, setDoNowOpen] = useState(false);
  const [oneThingOpen, setOneThingOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const brainDump = useBrainDump({ onTasksCreated: applyCreated });
  const workStartHour = settings?.work_start_hour ?? DEFAULT_SETTINGS.work_start_hour;
  const workEndHour = settings?.work_end_hour ?? DEFAULT_SETTINGS.work_end_hour;
  const doNow = useDoNow(tasks, paceModel, workStartHour, workEndHour);
  const haptics = useHaptics();
  const pro = usePro();
  // Every way of finishing a task (a row, Focus, One Thing) goes through here, so all of them feel the same:
  // one tap once the save has really succeeded. `silent` is for a moment that already had its own cue.
  const completeTask = async (taskId: string, actualMinutes: number, silent = false) => {
    const saved = await complete(taskId, actualMinutes);
    if (saved && !silent) haptics.play("taskCompleted");
    return saved;
  };
  const workMinutes = settings?.pomodoro_work_minutes ?? DEFAULT_SETTINGS.pomodoro_work_minutes;
  const oneThing = useOneThing({ tasks, energy: doNow.energy, workStartHour, workEndHour, onComplete: completeTask });
  const rescue = useRescue({ tasks, paceModel, workStartHour, workEndHour, onApply: updateMany });
  const sheetHandoff = useSheetHandoff();

  const closeOneThing = () => {
    oneThing.reset();
    setOneThingOpen(false);
  };

  const closeBrainDump = () => {
    brainDump.close();
    setBrainDumpOpen(false);
  };

  // The chooser and the add sheet each open another sheet: they close first and
  // the next one opens once they are gone (see useSheetHandoff).
  const openFromPick = (open: (value: boolean) => void) =>
    sheetHandoff.handOff(() => setPickOpen(false), () => open(true));

  // Brain Dump is Pro: free users get the paywall instead, once the add sheet is gone.
  const openBrainDump = () => pro.requirePro("brainDump", () => setBrainDumpOpen(true));
  const openBrainDumpFromAdd = () => sheetHandoff.handOff(closeTaskSheet, openBrainDump);

  // A Focus pill tapped inside "Fit my time": that sheet has to go before the session can show.
  const startFocusFromDoNow = (task: Task) =>
    sheetHandoff.handOff(() => setDoNowOpen(false), () => focusScreen.open(task));

  // Another sheet on screen would swallow the Focus screen (iOS shows only one at a time).
  const otherSheetOpen = taskSheet.open || brainDumpOpen || doNowOpen || oneThingOpen || pickOpen;
  const focusScreen = useFocusScreen({
    tasks,
    tasksReady,
    workMinutes,
    timerSoundEnabled: settings?.timer_chime_enabled,
    otherSheetOpen,
    completeTask,
  });

  const history = useMemo(() => buildTaskHistory(tasks), [tasks]);
  // The user's own task names help Talk hear them (names, places, brands).
  const taskTitles = useMemo(() => [...history.values()].map((entry) => entry.title), [history]);
  const stats = useMemo(() => computeStats(tasks), [tasks]);

  // "Today" is the phone's local calendar day; recomputed on every render so a
  // list left open past midnight updates on the next foreground reload.
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const usuals = useMemo(() => selectUsuals(tasks, todayKey), [tasks, todayKey]);
  // The Done section only shows what was finished today; older history lives in the Profile window's pace.
  const today = useMemo(() => {
    const { parts, anytime, done } = selectTodayByPart(tasks, todayKey);
    const doneToday = done.filter((task) => task.completed_at !== null && toLocalDateKey(new Date(task.completed_at)) === todayKey);
    return { parts, anytime, done: doneToday, pending: [...DAY_PARTS.flatMap((part) => parts[part]), ...anytime] };
  }, [tasks, todayKey]);
  // Events show when the phone allows calendars and the user kept them on Today (Settings).
  const calendarAccess = useCalendarAccess();
  const calendarShown = appearance.showCalendarOnToday && calendarAccess.access === "granted";
  const calendar = useCalendarItems(todayKey, calendarShown);
  const calendarByPart = useMemo(() => splitCalendarByPart(calendarShown ? calendar.items : []), [calendarShown, calendar.items]);
  const allDone = today.pending.length + today.done.length > 0 && today.pending.length === 0;
  const summary = { count: today.pending.length, totalMinutes: today.pending.reduce((total, task) => total + task.estimated_minutes, 0) };

  const minutesOf = (list: Task[]) => list.reduce((total, task) => total + task.estimated_minutes, 0);
  const sections: ListSection[] = [
    ...DAY_PARTS.filter((part) => today.parts[part].length > 0 || calendarByPart.parts[part].length > 0).map((part) => ({
      key: part,
      title: PART_TITLES[part],
      totalMinutes: minutesOf(today.parts[part]),
      data: today.parts[part],
    })),
    ...(today.anytime.length > 0
      ? [{ key: "anytime" as const, title: PART_TITLES.anytime, totalMinutes: minutesOf(today.anytime), data: today.anytime }]
      : []),
    ...(today.done.length > 0
      ? [
          {
            key: "done" as const,
            title: t("Done"),
            totalMinutes: today.done.reduce((total, task) => total + (task.actual_minutes ?? task.estimated_minutes), 0),
            data: today.done,
          },
        ]
      : []),
  ];

  // Today's Focus tasks (any task with a fixed start time) ordered by that time —
  // this is what "SESSION X OF Y" in the Focus modal counts against.
  const focusTasksToday = useMemo(
    () =>
      [...today.pending, ...today.done]
        .filter((task) => task.scheduled_time)
        .sort((a, b) => (a.scheduled_time! < b.scheduled_time! ? -1 : 1)),
    [today]
  );
  const focusSessionIndex = focusScreen.task ? focusTasksToday.findIndex((task) => task.id === focusScreen.task!.id) + 1 : 0;

  // One task row for both the Today list and the "What can I do now?" sheet,
  // which passes its own way of starting Focus (it has to close first).
  // The range timer's suggested min/max come from this task's own history
  // (see taskHistory.ts); with no completed history yet, both ends are its estimate.
  const editTask = (task: Task) => setTaskSheet({ open: true, editing: task });
  // Editing from inside another sheet: that sheet closes first, then the task sheet opens.
  const editTaskFrom = (closeSheet: () => void) => (task: Task) => sheetHandoff.handOff(closeSheet, () => editTask(task));
  const renderTaskItem = (
    task: Task,
    onStartFocus: (task: Task) => void = focusScreen.open,
    onEdit: (task: Task) => void = editTask
  ) => {
    const historyEntry = findExactMatch(history, task.title);
    const suggestedMin = historyEntry?.minMinutes ?? task.estimated_minutes;
    const suggestedMax = historyEntry?.maxMinutes ?? task.estimated_minutes;
    return (
      <TaskItem
        task={task}
        suggestedMin={Math.min(suggestedMin, suggestedMax)}
        suggestedMax={Math.max(suggestedMin, suggestedMax)}
        quickWinMinutes={appearance.quickWinMinutes}
        onComplete={completeTask}
        onDelete={remove}
        onPark={(taskId) => update(taskId, PARK_PATCH)}
        onEdit={onEdit}
        onStartFocus={onStartFocus}
      />
    );
  };

  const planReturned = () => {
    dayStart.dismiss();
    navigation.navigate("Todo" as never);
  };

  return (
    <LinearGradient colors={[theme.colors.background, theme.colors.backgroundEnd]} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader />
        <View style={styles.header}>
          <Text style={styles.eyebrow} numberOfLines={1}>
            {dayEyebrow(todayKey)}
          </Text>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
            {greetingForHour(now.getHours())}
          </Text>
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}

        {loading && tasks.length === 0 ? (
          <ActivityIndicator color={theme.colors.accent} style={styles.loader} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <View>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle} accessibilityRole="header">
                    {section.title}
                  </Text>
                  {section.data.length > 0 && (
                    <Text style={styles.sectionMeta}>
                      {section.data.length} · {section.totalMinutes} min
                    </Text>
                  )}
                </View>
                {section.key !== "anytime" && section.key !== "done" && (
                  <CalendarAgenda items={calendarByPart.parts[section.key]} onCompleteReminder={calendar.complete} showHeader={false} />
                )}
              </View>
            )}
            renderItem={({ item }) => renderTaskItem(item)}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme.colors.textSecondary} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>{t(TODAY_EMPTY)}</Text>
              </View>
            }
            ListHeaderComponent={
              <>
                <View style={styles.lineRow}>
                  <Text style={styles.line}>
                    {todayLine({
                      count: summary.count,
                      streakDays: stats.currentStreakDays,
                      doneToday: stats.todayCompleted > 0,
                      allDone,
                      start: heroStart(oneThing.firstPick, todayKey, appearance.quickWinMinutes),
                    })}
                  </Text>
                  {summary.count > 0 && <Text style={styles.totals}>{totalsLine(summary.count, summary.totalMinutes)}</Text>}
                </View>
                {summary.count > 0 && <Button label={t(WHAT_NOW_LABEL)} onPress={() => setPickOpen(true)} style={styles.whatNow} />}
                {dayStart.returnedCount > 0 && (
                  <View style={styles.returnedRow}>
                    <Text style={styles.returnedText}>{dayStartLine(dayStart.returnedCount)}</Text>
                    <TouchableOpacity onPress={planReturned} accessibilityRole="button" hitSlop={8}>
                      <Text style={styles.returnedAction}>{t(DAY_START_PLAN_LABEL)}</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {rescue.visible && (
                  <MoveTasksCard
                    summary={rescueSummary(rescue.moveCount)}
                    subtitle={rescueSubtitle(rescue.minutesLeft, rescue.minutesPlanned)}
                    icon="help-buoy-outline"
                    choices={rescue.choices}
                    saving={rescue.saving}
                    onChangeDestination={rescue.setDestination}
                    onApply={rescue.apply}
                    onDismiss={rescue.dismiss}
                  />
                )}
                <CalendarAgenda items={calendarByPart.top} onCompleteReminder={calendar.complete} />
              </>
            }
            ListFooterComponent={
              allDone ? (
                <EndOfDayCard
                  tasksToday={stats.todayCompleted}
                  minutesToday={stats.todayActualMinutes}
                  streakDays={stats.currentStreakDays}
                />
              ) : undefined
            }
          />
        )}

        <CaptureBar onAdd={() => setTaskSheet({ open: true, editing: null })} onBrainDump={openBrainDump} />

        <AddTaskSheet
          visible={taskSheet.open}
          editing={taskSheet.editing}
          history={history}
          usuals={usuals}
          workStartHour={workStartHour}
          workEndHour={workEndHour}
          taskRemindersEnabled={settings?.task_reminder_enabled ?? true}
          target="today"
          onAdd={create}
          onUndo={remove}
          onSave={update}
          onOpenBrainDump={openBrainDumpFromAdd}
          onClose={closeTaskSheet}
          onDismissed={sheetHandoff.onDismissed}
        />

        <BrainDumpSheet
          visible={brainDumpOpen}
          listenOnOpen
          taskTitles={taskTitles}
          state={brainDump.state}
          onChangeText={brainDump.setText}
          onSubmit={brainDump.submit}
          onToggle={brainDump.setIncluded}
          onChangeTitle={brainDump.setTitle}
          onCommit={brainDump.commit}
          onClose={closeBrainDump}
        />

        <PickNextTaskSheet
          visible={pickOpen}
          onDecideForMe={() => openFromPick(setOneThingOpen)}
          onFitMyTime={() => openFromPick(setDoNowOpen)}
          onClose={() => setPickOpen(false)}
          onDismissed={sheetHandoff.onDismissed}
        />

        <DoNowSheet
          visible={doNowOpen}
          availableMinutes={doNow.availableMinutes}
          energy={doNow.energy}
          selection={doNow.selection}
          hasPendingToday={doNow.hasPendingToday}
          atYourPace={hasLearnedPace(paceModel)}
          errorMessage={error}
          onChangeMinutes={doNow.setAvailableMinutes}
          onChangeEnergy={doNow.setEnergy}
          renderTask={(task) => renderTaskItem(task, startFocusFromDoNow, editTaskFrom(() => setDoNowOpen(false)))}
          onClose={() => setDoNowOpen(false)}
          onDismissed={sheetHandoff.onDismissed}
        />

        <OneThingSheet
          visible={oneThingOpen}
          phase={oneThing.phase}
          task={oneThing.task}
          remainingCount={oneThing.remainingCount}
          skippedCount={oneThing.skippedCount}
          minutes={oneThing.minutes}
          saving={oneThing.saving}
          completedTitle={oneThing.completedTitle}
          todayKey={oneThing.todayKey}
          errorMessage={error}
          onChangeMinutes={oneThing.setMinutes}
          onSkip={oneThing.skip}
          onResetSkipped={oneThing.resetSkipped}
          onStartConfirm={oneThing.startConfirm}
          onCancelConfirm={oneThing.cancelConfirm}
          onConfirm={oneThing.confirm}
          onNext={oneThing.next}
          onClose={closeOneThing}
        />

        <FocusSessionModal
          task={focusScreen.task}
          session={focusScreen.session}
          sessionIndex={focusSessionIndex}
          sessionTotal={focusTasksToday.length}
          workMinutes={workMinutes}
          breakMinutes={settings?.pomodoro_break_minutes ?? DEFAULT_SETTINGS.pomodoro_break_minutes}
          onClose={focusScreen.close}
          onPause={focusScreen.pause}
          onResume={focusScreen.resume}
          onDoneEarly={focusScreen.doneEarly}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const useStyles = makeStyles((theme) => ({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.sm,
    gap: 8, // breathing room between the date label and the greeting
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.largeTitle.fontSize,
    fontWeight: theme.typography.largeTitle.fontWeight,
    fontFamily: theme.typography.largeTitle.fontFamily,
    letterSpacing: theme.typography.largeTitle.letterSpacing,
  },
  eyebrow: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.eyebrow.fontSize,
    fontWeight: theme.typography.eyebrow.fontWeight,
    letterSpacing: theme.typography.eyebrow.letterSpacing,
  },
  errorText: {
    color: theme.colors.danger,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  loader: {
    marginTop: theme.spacing.xl,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
  },
  lineRow: {
    paddingHorizontal: 4,
    gap: 2,
  },
  line: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: theme.typography.headline.fontWeight,
  },
  totals: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  whatNow: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  returnedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    marginTop: theme.spacing.sm,
  },
  returnedText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.subhead.fontSize,
  },
  returnedAction: {
    color: theme.colors.accent,
    fontSize: theme.typography.subhead.fontSize,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: theme.spacing.sm,
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 10,
  },
  sectionTitle: {
    flexShrink: 1,
    color: theme.colors.textPrimary,
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  sectionMeta: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  emptyState: {
    alignItems: "center",
    marginTop: theme.spacing.xl,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    textAlign: "center",
    paddingHorizontal: theme.spacing.lg,
  },
}));
