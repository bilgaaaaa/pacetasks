import React, { useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { getCategory } from "../lib/categories";
import { confirmDestructive } from "../lib/confirmDestructive";
import { DEFAULT_DUE_CHOICE } from "../lib/dueOptions";
import { deleteTaskPrompt, taskDetailLine } from "../lib/taskActionsCopy";
import {
  BRING_BACK_ON_LABEL,
  CAN_BE_ANYWHERE_LABEL,
  HOME_ONLY_TAG,
  NEEDS_HOME_LABEL,
  PICK_A_DAY_LABEL,
  SOMEDAY_LABEL,
  SOMEDAY_UNTIL_LABEL,
  TODO_MENU_LABEL,
  TODO_TODAY_PILL,
  todoDeadlineLabel,
} from "../lib/todoCopy";
import { Task } from "../lib/types";
import { DayPicker } from "./DayPicker";
import { t } from "../i18n";

interface Props {
  task: Task;
  todayKey: string;
  onPlanToday: (task: Task) => void;
  onPlanDay: (task: Task, dateKey: string) => void;
  onSetNeedsHome: (task: Task, needsHome: boolean) => void;
  onPark: (task: Task) => void;
  onParkUntil: (task: Task, dateKey: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void; // called only after the user confirmed
}

// One task in To do: its title (tap to edit), size, deadline and "Home only";
// a Today pill that puts it on today; and a menu to pick a day, say whether it
// needs home, park it (for good or until a day) or delete it. Presentational:
// the screen turns each choice into a patch from @domain/taskPatch.
export function TodoRow({ task, todayKey, onPlanToday, onPlanDay, onSetNeedsHome, onPark, onParkUntil, onEdit, onDelete }: Props) {
  const { theme } = useTheme();
  const styles = useStyles();
  // The menu and its two day pickers share one dialog, so no dialog ever opens over another.
  const [panel, setPanel] = useState<"menu" | "day" | "until" | null>(null);
  const close = () => setPanel(null);
  const needsHome = task.place_need === "home";
  const deadline = todoDeadlineLabel(task.due_date, todayKey);
  const meta = [
    taskDetailLine(task.category ? getCategory(task.category).label : null, task.estimated_minutes),
    deadline,
  ]
    .filter(Boolean)
    .join(" · ");

  const menuItem = (label: string, onPress: () => void, destructive = false) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.menuText, destructive && styles.menuTextDestructive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.rowText}
        onPress={() => onEdit(task)}
        accessibilityRole="button"
        accessibilityLabel={t("Edit {0}", task.title)}
      >
        <Text style={styles.taskTitle} numberOfLines={3}>
          {task.title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
          {needsHome && <Text style={styles.homeTag}>{t(HOME_ONLY_TAG)}</Text>}
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.todayButton}
        onPress={() => onPlanToday(task)}
        accessibilityRole="button"
        accessibilityLabel={`${t(TODO_TODAY_PILL)}: ${task.title}`}
      >
        <Text style={styles.todayText}>{t(TODO_TODAY_PILL)}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.moreButton}
        onPress={() => setPanel("menu")}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t(TODO_MENU_LABEL, task.title)}
      >
        <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>

      <Modal visible={panel !== null} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close}>
          <Pressable style={styles.card} onPress={() => undefined}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {panel === "until" ? t(BRING_BACK_ON_LABEL) : task.title}
            </Text>
            {panel === "menu" && (
              <>
                {menuItem(t(PICK_A_DAY_LABEL), () => setPanel("day"))}
                {menuItem(t(needsHome ? CAN_BE_ANYWHERE_LABEL : NEEDS_HOME_LABEL), () => {
                  close();
                  onSetNeedsHome(task, !needsHome);
                })}
                {menuItem(t(SOMEDAY_LABEL), () => {
                  close();
                  onPark(task);
                })}
                {menuItem(t(SOMEDAY_UNTIL_LABEL), () => setPanel("until"))}
                {menuItem(
                  t("Delete"),
                  () => {
                    close();
                    confirmDestructive(deleteTaskPrompt(task.title), () => onDelete(task.id));
                  },
                  true
                )}
              </>
            )}
            {(panel === "day" || panel === "until") && (
              <DayPicker
                todayKey={todayKey}
                value={DEFAULT_DUE_CHOICE}
                daysOnly
                onChange={(choice) => {
                  if (choice.kind !== "day") return;
                  const picked = panel;
                  close();
                  if (picked === "day") onPlanDay(task, choice.dateKey);
                  else onParkUntil(task, choice.dateKey);
                }}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  taskTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: theme.typography.headline.fontWeight,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  meta: {
    flexShrink: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
  },
  homeTag: {
    color: theme.colors.accentDark,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: theme.typography.caption.fontWeight,
    overflow: "hidden",
  },
  todayButton: {
    backgroundColor: theme.colors.accentDark,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  todayText: {
    color: theme.colors.onAccent,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "700",
  },
  moreButton: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: "center",
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  cardTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
    marginBottom: theme.spacing.xs,
  },
  menuItem: {
    paddingVertical: theme.spacing.sm + 2,
  },
  menuText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.body.fontSize,
  },
  menuTextDestructive: {
    color: theme.colors.danger,
  },
}));
