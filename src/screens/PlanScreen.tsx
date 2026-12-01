import React from "react";
import { SafeAreaView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { AppHeader } from "../components/AppHeader";
import { makeStyles, useTheme } from "../hooks/useTheme";
import { TAB_PLAN } from "../lib/windowCopy";
import { t } from "../i18n";

// The Plan tab.
export function PlanScreen() {
  const { theme } = useTheme();
  const styles = useStyles();
  return (
    <LinearGradient colors={[theme.colors.background, theme.colors.backgroundEnd]} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title={t(TAB_PLAN)} />
      </SafeAreaView>
    </LinearGradient>
  );
}

const useStyles = makeStyles(() => ({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
}));
