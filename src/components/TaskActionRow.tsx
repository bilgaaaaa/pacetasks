import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getCategory } from "../lib/categories";
import { confirmDestructive } from "../lib/confirmDestructive";
import { deleteTaskPrompt, taskDetailLine } from "../lib/taskActionsCopy";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { Task } from "../lib/types";
import { t } from "../i18n";

interface Props {
  task: Task;
  actionLabel: string; // the one way back onto Today, e.g. "Bring back"
  onAction: (task: Task) => void;
  onEdit: (task: Task) => void; // tapping the title opens the task to change it
  onDelete: (taskId: string) => void; // called only after the user confirmed
  note?: string | null; // one more detail after the length, e.g. "back on 12 Jan"
}

// A parked task: its title (tap to edit), one pill to bring it back, and a small
// trash that asks before deleting. Used by To do's Someday section.
export function TaskActionRow({ task, actionLabel, onAction, onEdit, onDelete, note = null }: Props) {
  const { theme } = useTheme();
  const styles = useStyles();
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
        <Text style={styles.meta} numberOfLines={1}>
          {taskDetailLine(task.category ? getCategory(task.category).label : null, task.estimated_minutes)}
          {note ? ` · ${note}` : ""}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => onAction(task)}
        accessibilityRole="button"
        accessibilityLabel={`${actionLabel}: ${task.title}`}
      >
        <Text style={styles.actionText}>{actionLabel}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => confirmDestructive(deleteTaskPrompt(task.title), () => onDelete(task.id))}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t("Delete {0}", task.title)}
      >
        <Ionicons name="trash-outline" size={16} color={theme.colors.textTertiary} />
      </TouchableOpacity>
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
  meta: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.footnote.fontSize,
  },
  actionButton: {
    backgroundColor: theme.colors.accentDark,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  actionText: {
    color: theme.colors.onAccent,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "700",
  },
  deleteButton: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
}));
