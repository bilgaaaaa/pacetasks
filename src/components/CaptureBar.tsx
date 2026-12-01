import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { t } from "../i18n";

interface Props {
  onAdd: () => void;
  onBrainDump: () => void;
}

// The always-visible capture bar at the foot of Today and To do: one wide
// button that opens the add sheet and the microphone for Brain Dump, so a
// thought can be caught from either tab the same way.
export function CaptureBar({ onAdd, onBrainDump }: Props) {
  const { theme } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.captureBar}>
      <TouchableOpacity style={styles.addButton} onPress={onAdd} accessibilityRole="button" accessibilityLabel={t("Add a task")}>
        <Text style={styles.addButtonText} numberOfLines={1}>
          {t("Add a task…")}
        </Text>
        <View style={styles.addButtonIcon}>
          <Ionicons name="add" size={22} color={theme.colors.onAccent} />
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.micButton}
        onPress={onBrainDump}
        accessibilityRole="button"
        accessibilityLabel={t("Brain dump: say everything at once")}
      >
        <Ionicons name="mic-outline" size={22} color={theme.colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  captureBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: theme.colors.backgroundEnd,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
  addButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
    minHeight: 52,
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  addButtonText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body.fontSize,
  },
  addButtonIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  micButton: {
    width: 52,
    height: 52,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
}));
