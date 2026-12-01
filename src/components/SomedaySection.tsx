import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { BRING_BACK_LABEL, somedayBackLabel, somedayHeading } from "../lib/todoCopy";
import { Task } from "../lib/types";
import { TaskActionRow } from "./TaskActionRow";
import { t } from "../i18n";

interface Props {
  tasks: Task[]; // parked tasks, from selectSomedayTasks
  onBringBack: (taskId: string) => void;
  onDelete: (taskId: string) => void; // already confirmed by the row
  onEdit: (task: Task) => void;
}

// The bottom of To do: the "someday" tasks, collapsed to one line until opened,
// so parked tasks stay out of the way without being out of reach. A task parked
// until a day says when it comes back by itself. Presentational.
export function SomedaySection({ tasks, onBringBack, onDelete, onEdit }: Props) {
  const { theme } = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  if (tasks.length === 0) return null;
  return (
    <View style={styles.section}>
      <TouchableOpacity
        style={styles.heading}
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.headingText}>{somedayHeading(tasks.length)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={theme.colors.textSecondary} />
      </TouchableOpacity>
      {open &&
        tasks.map((task) => (
          <TaskActionRow
            key={task.id}
            task={task}
            actionLabel={t(BRING_BACK_LABEL)}
            note={task.someday_until ? somedayBackLabel(task.someday_until) : null}
            onAction={(parked) => onBringBack(parked.id)}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  section: {
    marginTop: theme.spacing.md,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
  },
  headingText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.subhead.fontSize,
    fontWeight: "600",
  },
}));
