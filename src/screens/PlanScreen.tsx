import React, { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, SafeAreaView, SectionList, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { toLocalDateKey } from "@domain/dates";
import { planPatch, reschedulePatch, UNPLAN_PATCH } from "@domain/taskPatch";
import { AppHeader } from "../components/AppHeader";
import { Button } from "../components/Button";
import { ErrorBanner } from "../components/ErrorBanner";
import { MoveTaskSheet } from "../components/MoveTaskSheet";
import { useTasks } from "../hooks/useTasks";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { getCategory } from "../lib/categories";
import { PLAN_DAY_EMPTY, PLAN_SUBTITLE, planDayHeading } from "../lib/planCopy";
import { selectPlanDays } from "../lib/planDays";
import { taskDetailLine } from "../lib/taskActionsCopy";
import { Task } from "../lib/types";
import { TAB_PLAN } from "../lib/windowCopy";
import { t, tn } from "../i18n";

// How far ahead the Plan list looks; the week and month views come with Plan my week's part 3.
const PLAN_DAYS = 14;

// The Plan tab: the next two weeks, today first, each day with the tasks planned
// or set for it. Tapping a task moves it to another day, or sends a planned task
// back to To do.
export function PlanScreen() {
  const { theme } = useTheme();
  const styles = useStyles();
  const { tasks, loading, error, refresh, update } = useTasks();
  const [moving, setMoving] = useState<Task | null>(null);
  const todayKey = toLocalDateKey(new Date());
  const days = useMemo(() => selectPlanDays(tasks, todayKey, PLAN_DAYS), [tasks, todayKey]);
  const sections = days.map((day) => ({ key: day.dateKey, data: day.tasks }));
  // A list that failed to load is not an empty plan: it says so and offers a retry.
  const loadFailed = error !== null && tasks.length === 0;

  // A planned task moves its planned day; a task on its own fixed day moves that day.
  const move = (task: Task, dateKey: string) => {
    setMoving(null);
    void update(task.id, task.planned_date !== null ? planPatch(dateKey, null) : reschedulePatch(task, dateKey));
  };
  const backToTodo = (task: Task) => {
    setMoving(null);
    void update(task.id, UNPLAN_PATCH);
  };

  return (
    <LinearGradient colors={[theme.colors.background, theme.colors.backgroundEnd]} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title={t(TAB_PLAN)} />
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
            ListHeaderComponent={
              <>
                <Text style={styles.subtitle}>{t(PLAN_SUBTITLE)}</Text>
                {error && <Text style={styles.errorText}>{error}</Text>}
              </>
            }
            renderSectionHeader={({ section }) => (
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle} accessibilityRole="header">
                  {planDayHeading(section.key, todayKey)}
                </Text>
                <Text style={styles.dayMeta}>
                  {section.data.length > 0 ? tn(section.data.length, "1 task", "{0} tasks") : t(PLAN_DAY_EMPTY)}
                </Text>
              </View>
            )}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.row}
                onPress={() => setMoving(item)}
                accessibilityRole="button"
                accessibilityHint={t("Move to another day")}
              >
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.rowMeta} numberOfLines={1}>
                  {taskDetailLine(item.category ? getCategory(item.category).label : null, item.estimated_minutes)}
                </Text>
              </TouchableOpacity>
            )}
          />
        )}
        <MoveTaskSheet
          task={moving}
          todayKey={todayKey}
          canGoBackToTodo={moving?.planned_date != null}
          onMove={move}
          onBackToTodo={backToTodo}
          onClose={() => setMoving(null)}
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
  listContent: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.subhead.fontSize,
    paddingHorizontal: 4,
    paddingTop: theme.spacing.xs,
  },
  errorText: {
    color: theme.colors.danger,
    paddingHorizontal: 4,
    marginTop: theme.spacing.sm,
  },
  dayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: theme.spacing.sm,
    paddingHorizontal: 4,
    paddingTop: 18,
    paddingBottom: 8,
  },
  dayTitle: {
    flexShrink: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
  },
  dayMeta: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "500",
  },
  row: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    marginBottom: theme.spacing.xs,
    gap: 2,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.body.fontSize,
    fontWeight: "600",
  },
  rowMeta: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
  },
}));
