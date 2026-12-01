import React, { useRef } from "react";
import { Modal, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { makeStyles } from "../hooks/useTheme";
import type { SettingsSection } from "../hooks/useWindows";
import { isFocusBridgeAvailable } from "../lib/deskfocusBridge";
import { CLOSE_LABEL, SETTINGS_LABEL } from "../lib/windowCopy";
import { CalendarsWidgetSettings } from "./settings/CalendarsWidgetSettings";
import { GeneralSettings } from "./settings/GeneralSettings";
import { t } from "../i18n";

interface Props {
  section: SettingsSection | null; // null = closed
  userId: string | undefined;
  onClose: () => void;
}

// Calendars and the widget are about the iPhone widget, so they show only where it exists.
const hasDeskfocus = isFocusBridgeAvailable();

// The Settings window, opened by the gear on every tab: the app's settings, then
// Calendars and widget (the old DeskFocus tab). Full screen over the tabs, so
// settings never take a tab of their own; the widget's gear opens it on Calendars and widget.
export function SettingsWindow({ section, userId, onClose }: Props) {
  const styles = useStyles();
  const scroll = useRef<ScrollViewInstance>(null);
  const visible = section !== null;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.window}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {t(SETTINGS_LABEL)}
          </Text>
          <TouchableOpacity onPress={onClose} accessibilityRole="button" style={styles.close} hitSlop={8}>
            <Text style={styles.closeText}>{t(CLOSE_LABEL)}</Text>
          </TouchableOpacity>
        </View>
        <ScrollView ref={scroll} contentContainerStyle={styles.content}>
          <GeneralSettings userId={userId} />
          {hasDeskfocus && (
            <View
              // Settings above may still be loading, so this follows every new position until it settles.
              onLayout={(event) => {
                if (section === "calendars") scroll.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: false });
              }}
            >
              <CalendarsWidgetSettings active={visible} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
  window: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.largeTitle.fontSize,
    fontWeight: theme.typography.largeTitle.fontWeight,
    fontFamily: theme.typography.largeTitle.fontFamily,
    letterSpacing: theme.typography.largeTitle.letterSpacing,
  },
  close: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  closeText: {
    color: theme.colors.accent,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "600",
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
  },
}));
