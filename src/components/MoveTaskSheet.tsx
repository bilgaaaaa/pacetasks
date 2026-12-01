import React from "react";
import { Modal, Pressable, Text } from "react-native";
import { makeStyles } from "../hooks/useTheme";
import { DEFAULT_DUE_CHOICE } from "../lib/dueOptions";
import { BACK_TO_TODO_LABEL, MOVE_TITLE } from "../lib/planCopy";
import { Task } from "../lib/types";
import { Button } from "./Button";
import { DayPicker } from "./DayPicker";
import { t } from "../i18n";

interface Props {
  task: Task | null; // null = closed
  todayKey: string;
  canGoBackToTodo: boolean; // only a planned task can go back; a fixed day is the user's own
  onMove: (task: Task, dateKey: string) => void;
  onBackToTodo: (task: Task) => void;
  onClose: () => void;
}

// The Plan tab's Move dialog: pick another day for a task, or send a planned task
// back to To do. Presentational: the screen picks the patch for the task.
export function MoveTaskSheet({ task, todayKey, canGoBackToTodo, onMove, onBackToTodo, onClose }: Props) {
  const styles = useStyles();
  return (
    <Modal visible={task !== null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => undefined}>
          <Text style={styles.eyebrow}>{t(MOVE_TITLE)}</Text>
          <Text style={styles.title} numberOfLines={3}>
            {task?.title ?? ""}
          </Text>
          <DayPicker
            todayKey={todayKey}
            value={DEFAULT_DUE_CHOICE}
            daysOnly
            onChange={(choice) => {
              if (task && choice.kind === "day") onMove(task, choice.dateKey);
            }}
          />
          {canGoBackToTodo && task && (
            <Button label={t(BACK_TO_TODO_LABEL)} variant="secondary" onPress={() => onBackToTodo(task)} />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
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
    gap: theme.spacing.sm,
  },
  eyebrow: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.eyebrow.fontSize,
    fontWeight: theme.typography.eyebrow.fontWeight,
    letterSpacing: theme.typography.eyebrow.letterSpacing,
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
  },
}));
