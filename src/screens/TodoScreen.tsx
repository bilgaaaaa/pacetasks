import React, { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, SafeAreaView, SectionList, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { partForTiming } from "@domain/dayParts";
import { toLocalDateKey } from "@domain/dates";
import { buildTaskHistory } from "@domain/taskHistory";
import { PARK_PATCH, parkUntilPatch, planPatch, UNPARK_PATCH } from "@domain/taskPatch";
import { selectSomedayTasks, selectTodoTasks } from "@domain/todayTasks";
import type { TodoGroups } from "@domain/todayTasks";
import { AddTaskSheet } from "../components/AddTaskSheet";
import { AppHeader } from "../components/AppHeader";
import { BrainDumpSheet } from "../components/BrainDumpSheet";
import { Button } from "../components/Button";
import { CaptureBar } from "../components/CaptureBar";
import { ErrorBanner } from "../components/ErrorBanner";
import { SomedaySection } from "../components/SomedaySection";
import { TodoRow } from "../components/TodoRow";
import { WeeklyResetSheet } from "../components/WeeklyResetSheet";
import { useBrainDump } from "../hooks/useBrainDump";
import { usePro } from "../hooks/usePro";
import { useSettings } from "../hooks/useSettings";
import { useSheetHandoff } from "../hooks/useSheetHandoff";
import { useTasks } from "../hooks/useTasks";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { useWeeklyReset } from "../hooks/useWeeklyReset";
import { DEFAULT_SETTINGS } from "../lib/settingsApi";
import { TODO_EMPTY, TODO_GROUP_TITLES, todoGroupCount } from "../lib/todoCopy";
import { Task } from "../lib/types";
import { TAB_TODO } from "../lib/windowCopy";
import { t } from "../i18n";

const GROUP_ORDER: (keyof TodoGroups)[] = ["thisWeek", "later", "noDeadline"];

// The To do tab: every pending task that is not on a day yet, deadlines this
// week first, then later deadlines, then tasks with no deadline, with Someday
// collapsed at the bottom. Each task can go on Today in one tap or on any day
// from its menu; the add bar and Brain Dump add here without planning a day.
// Weekly Reset sits at the foot, since the tasks it reviews wait here.
export function TodoScreen() {
  const { theme } = useTheme();
  const styles = useStyles();
  const { tasks, loading, error, refresh, create, applyCreated, update, remove } = useTasks();
  const { settings } = useSettings();
  const pro = usePro();
  const sheetHandoff = useSheetHandoff();
  const brainDump = useBrainDump({ onTasksCreated: applyCreated });
  const weeklyReset = useWeeklyReset({ tasks, onUpdate: update, onRemove: remove });
  // One sheet adds and edits. `editing` stays while it slides away, so its heading doesn't flip.
  const [taskSheet, setTaskSheet] = useState<{ open: boolean; editing: Task | null }>({ open: false, editing: null });
  const [brainDumpOpen, setBrainDumpOpen] = useState(false);
  const [weeklyResetOpen, setWeeklyResetOpen] = useState(false);

  const todayKey = toLocalDateKey(new Date());
  const groups = useMemo(() => selectTodoTasks(tasks, todayKey), [tasks, todayKey]);
  const someday = useMemo(() => selectSomedayTasks(tasks), [tasks]);
  const sections = GROUP_ORDER.filter((key) => groups[key].length > 0).map((key) => ({ key, data: groups[key] }));
  const history = useMemo(() => buildTaskHistory(tasks), [tasks]);
  // The user's own task names help Talk hear them (names, places, brands).
  const taskTitles = useMemo(() => [...history.values()].map((entry) => entry.title), [history]);
  // A list that failed to load is not an empty To do: it says so and offers a retry.
  const loadFailed = error !== null && tasks.length === 0;

  const closeTaskSheet = () => setTaskSheet((sheet) => ({ ...sheet, open: false }));
  const closeBrainDump = () => {
    brainDump.close();
    setBrainDumpOpen(false);
  };
  const closeWeeklyReset = () => {
    weeklyReset.reset();
    setWeeklyResetOpen(false);
  };
  // Brain Dump is Pro: free users get the paywall instead, once the add sheet is gone.
  const openBrainDump = () => pro.requirePro("brainDump", () => setBrainDumpOpen(true));
  const openBrainDumpFromAdd = () => sheetHandoff.handOff(closeTaskSheet, openBrainDump);
  const editTask = (task: Task) => setTaskSheet({ open: true, editing: task });

  const renderRow = (task: Task) => (
    <TodoRow
      task={task}
      todayKey={todayKey}
      onPlanToday={(picked) => update(picked.id, planPatch(todayKey, partForTiming(picked.timing)))}
      onPlanDay={(picked, dateKey) => update(picked.id, planPatch(dateKey, null))}
      onSetNeedsHome={(picked, needsHome) => update(picked.id, { place_need: needsHome ? "home" : "anywhere" })}
      onPark={(picked) => update(picked.id, PARK_PATCH)}
      onParkUntil={(picked, dateKey) => update(picked.id, parkUntilPatch(dateKey))}
      onEdit={editTask}
      onDelete={remove}
    />
  );

  return (
    <LinearGradient colors={[theme.colors.background, theme.colors.backgroundEnd]} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title={t(TAB_TODO)} />

        {loading && tasks.length === 0 ? (
          <ActivityIndicator color={theme.colors.accent} style={styles.loader} />
        ) : loadFailed ? (
          <View style={styles.loadError}>
            <ErrorBanner message={t("Your tasks could not be loaded. {0}", error)} />
            <Button label={t("Try again")} variant="secondary" onPress={refresh} />
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={theme.colors.textSecondary} />}
            ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : undefined}
            renderSectionHeader={({ section }) => (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  {TODO_GROUP_TITLES[section.key]}
                </Text>
                <Text style={styles.sectionMeta}>{todoGroupCount(section.data.length)}</Text>
              </View>
            )}
            renderItem={({ item }) => renderRow(item)}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>{t(TODO_EMPTY)}</Text>
              </View>
            }
            ListFooterComponent={
              <>
                <SomedaySection
                  tasks={someday}
                  onBringBack={(taskId) => update(taskId, UNPARK_PATCH)}
                  onDelete={remove}
                  onEdit={editTask}
                />
                {weeklyReset.pendingCount > 0 && (
                  <TouchableOpacity onPress={() => setWeeklyResetOpen(true)} style={styles.footerLink} accessibilityRole="button">
                    <Text style={styles.footerLinkText}>{t("Weekly reset · {0} to review", weeklyReset.pendingCount)}</Text>
                  </TouchableOpacity>
                )}
              </>
            }
          />
        )}

        <CaptureBar onAdd={() => setTaskSheet({ open: true, editing: null })} onBrainDump={openBrainDump} />

        <AddTaskSheet
          visible={taskSheet.open}
          editing={taskSheet.editing}
          history={history}
          usuals={[]}
          workStartHour={settings?.work_start_hour ?? DEFAULT_SETTINGS.work_start_hour}
          workEndHour={settings?.work_end_hour ?? DEFAULT_SETTINGS.work_end_hour}
          taskRemindersEnabled={settings?.task_reminder_enabled ?? true}
          target="todo"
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

        <WeeklyResetSheet
          visible={weeklyResetOpen}
          phase={weeklyReset.phase}
          pendingCount={weeklyReset.pendingCount}
          reasonCounts={weeklyReset.reasonCounts}
          item={weeklyReset.item}
          index={weeklyReset.index}
          total={weeklyReset.total}
          tally={weeklyReset.tally}
          saving={weeklyReset.saving}
          todayKey={weeklyReset.todayKey}
          errorMessage={error}
          onStart={weeklyReset.start}
          onDecide={weeklyReset.decide}
          onClose={closeWeeklyReset}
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
  loader: {
    marginTop: theme.spacing.xl,
  },
  loadError: {
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  errorText: {
    color: theme.colors.danger,
    paddingHorizontal: 4,
    marginBottom: theme.spacing.sm,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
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
  footerLink: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  footerLinkText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: theme.typography.footnote.fontWeight,
  },
}));
