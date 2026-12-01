import React, { useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, Linking, Text, TouchableOpacity, View } from "react-native";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, makeStyles, useTheme } from "./src/hooks/useTheme";
import { useSession } from "./src/hooks/useSession";
import { useAppUpdate } from "./src/hooks/useAppUpdate";
import { UpdateSheet } from "./src/components/UpdateSheet";
import { PaywallSheet } from "./src/components/PaywallSheet";
import { isFocusBridgeAvailable } from "./src/lib/deskfocusBridge";
import { DESKFOCUS_LINK_PREFIX, DESKFOCUS_SETTINGS_PATH } from "./src/lib/widgetSettings";
import { ProProvider, usePro } from "./src/hooks/usePro";
import { SettingsProvider } from "./src/hooks/useSettings";
import { TasksProvider } from "./src/hooks/useTasks";
import { useWindows, WindowsProvider } from "./src/hooks/useWindows";
import { Button } from "./src/components/Button";
import { SESSION_ERROR_HINT, SESSION_ERROR_TITLE, SESSION_RETRY_LABEL } from "./src/lib/sessionCopy";
import { TAB_PLAN, TAB_TODAY, TAB_TODO } from "./src/lib/windowCopy";
import { TaskListScreen } from "./src/screens/TaskListScreen";
import { PlanScreen } from "./src/screens/PlanScreen";
import { TodoScreen } from "./src/screens/TodoScreen";
import { Language, t } from "./src/i18n";

const Tab = createBottomTabNavigator();

// DeskFocus is the iPhone widget, so its link exists only where the widget does.
const hasDeskfocus = isFocusBridgeAvailable();

const DESKFOCUS_SETTINGS_URL = DESKFOCUS_LINK_PREFIX + DESKFOCUS_SETTINGS_PATH;

// The widget's gear opens pacetasks://deskfocus-settings: the Settings window on
// Calendars and widget, whether the link started the app or reached it while open.
function DeskfocusSettingsLink() {
  const { openSettings } = useWindows();
  useEffect(() => {
    const handle = (url: string | null | undefined) => {
      if (url?.startsWith(DESKFOCUS_SETTINGS_URL)) openSettings("calendars");
    };
    Linking.getInitialURL()
      .then(handle)
      .catch((e) => console.warn("[App] reading the opening link failed", e));
    const subscription = Linking.addEventListener("url", ({ url }) => handle(url));
    return () => subscription.remove();
  }, [openSettings]);
  return null;
}

// Text-only pill tab bar matching the design: a single rounded bar, the
// active tab shown as a filled ink pill, inactive tabs plain secondary text.
// Kept compact, and padded by the bottom safe-area inset so it clears the
// home indicator without a fixed gap on phones that have none.
function PillTabBar({ state, descriptors, navigation, insets }: any) {
  const styles = useStyles();
  const bottomInset = insets?.bottom ?? 0;
  return (
    <View style={[styles.tabBarWrapper, { paddingBottom: Math.max(bottomInset, 8) }]}>
      <View style={styles.tabBar}>
        {state.routes.map((route: any, index: number) => {
          const isFocused = state.index === index;
          const label = String(descriptors[route.key]?.options.tabBarLabel ?? route.name).toUpperCase();

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={[styles.tab, isFocused && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
            >
              <Text
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                maxFontSizeMultiplier={1.3}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// The one paywall for the whole app, shown whenever usePro opens it.
function ProPaywall() {
  const pro = usePro();
  return (
    <PaywallSheet
      paywall={pro.paywall}
      status={pro.status}
      onPurchase={(plan) => void pro.purchase(plan.id)}
      onRestore={() => void pro.restore()}
      onManage={pro.manageSubscription}
      onRetry={() => pro.openPaywall(pro.paywall.reason)}
      onClose={pro.closePaywall}
    />
  );
}

// Waits for the anonymous Supabase session and the saved appearance, loads the
// user's settings, tasks and Pro status once (SettingsProvider, TasksProvider, ProProvider), then wires the
// tabs (Today / Plan / To do) behind the pill tab bar, with the Profile and Settings windows over them.
// A newer App Store version is offered on top, once the app is ready.
function AppContent() {
  const { theme, language, appearanceLoaded } = useTheme();
  // A language change rebuilds the screens so every text switches at once. It can
  // only happen in Settings, so the rebuilt app opens with the Settings window.
  const shownLanguage = useRef<Language | null>(null);
  const languageChanged = useRef(false);
  if (appearanceLoaded && shownLanguage.current !== language) {
    languageChanged.current = shownLanguage.current !== null;
    shownLanguage.current = language;
  }
  const styles = useStyles();
  const { session, loading, failed, retry } = useSession();
  const appUpdate = useAppUpdate();

  const navigationTheme = useMemo(() => {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.textPrimary,
        border: theme.colors.border,
        primary: theme.colors.accent,
      },
    };
  }, [theme]);

  if (loading || !appearanceLoaded) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={theme.colors.accent} size="large" />
      </View>
    );
  }

  if (failed) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle} accessibilityRole="header">
          {t(SESSION_ERROR_TITLE)}
        </Text>
        <Text style={styles.errorHint}>{t(SESSION_ERROR_HINT)}</Text>
        <Button label={t(SESSION_RETRY_LABEL)} onPress={retry} style={styles.retryButton} />
      </View>
    );
  }

  const userId = session?.user.id;

  return (
    <SettingsProvider userId={userId}>
      <TasksProvider userId={userId}>
        <ProProvider userId={userId}>
          <WindowsProvider key={language} session={session} openSettingsFirst={languageChanged.current}>
            <NavigationContainer theme={navigationTheme}>
              <StatusBar style={theme.isDark ? "light" : "dark"} />
              <Tab.Navigator
                initialRouteName="Today"
                screenOptions={{ headerShown: false }}
                tabBar={(props) => <PillTabBar {...props} />}
              >
                <Tab.Screen name="Today" options={{ tabBarLabel: t(TAB_TODAY) }}>
                  {() => <TaskListScreen userId={userId} />}
                </Tab.Screen>
                <Tab.Screen name="Plan" component={PlanScreen} options={{ tabBarLabel: t(TAB_PLAN) }} />
                <Tab.Screen name="Todo" component={TodoScreen} options={{ tabBarLabel: t(TAB_TODO) }} />
              </Tab.Navigator>
            </NavigationContainer>
            {hasDeskfocus && <DeskfocusSettingsLink />}
          </WindowsProvider>
          <UpdateSheet update={appUpdate.update} onUpdateNow={appUpdate.updateNow} onLater={appUpdate.later} />
          <ProPaywall />
        </ProProvider>
      </TasksProvider>
    </SettingsProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const useStyles = makeStyles((theme) => ({
  centered: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.lg,
  },
  errorTitle: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
    textAlign: "center",
  },
  errorHint: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.subhead.fontSize,
    textAlign: "center",
    marginTop: theme.spacing.sm,
  },
  retryButton: {
    marginTop: theme.spacing.lg,
  },
  tabBarWrapper: {
    backgroundColor: theme.colors.backgroundEnd,
    paddingHorizontal: theme.spacing.md,
    paddingTop: 2,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.pill,
    padding: 3,
    gap: 3,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 4,
    borderRadius: theme.radius.pill,
  },
  tabActive: {
    backgroundColor: theme.colors.textPrimary,
  },
  tabLabel: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  tabLabelActive: {
    color: theme.colors.surface,
  },
}));
