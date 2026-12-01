import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { useWindows } from "../hooks/useWindows";
import { SETTINGS_LABEL } from "../lib/windowCopy";
import { ProfileButton } from "./ProfileButton";
import { t } from "../i18n";

interface Props {
  title?: string;
}

// The top of every tab: the profile button on the left and the settings gear on
// the right, which open their windows, so profile and settings are one tap from anywhere.
export function AppHeader({ title }: Props) {
  const { theme } = useTheme();
  const styles = useStyles();
  const windows = useWindows();
  return (
    <View style={styles.row}>
      <ProfileButton photoUri={windows.profile.photoUri} initials={windows.profile.initials} onPress={windows.openProfile} />
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title ?? ""}
      </Text>
      <TouchableOpacity
        onPress={() => windows.openSettings()}
        accessibilityRole="button"
        accessibilityLabel={t(SETTINGS_LABEL)}
        hitSlop={8}
        style={styles.gear}
      >
        <Ionicons name="settings-outline" size={22} color={theme.colors.textPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm + 4,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xs,
  },
  title: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
  },
  gear: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
}));
