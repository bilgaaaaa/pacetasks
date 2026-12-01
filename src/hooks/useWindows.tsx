import React, { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { ProfileWindow } from "../components/ProfileWindow";
import { SettingsWindow } from "../components/SettingsWindow";
import { profileInitials } from "../lib/profileBadge";
import { useAccount } from "./useAccount";
import { useProfilePhoto } from "./useProfilePhoto";

// Where the Settings window opens: at the top, or on Calendars and widget (the DeskFocus widget's gear).
export type SettingsSection = "general" | "calendars";

// What the round profile button shows.
export interface ProfileBadge {
  photoUri: string | null;
  initials: string | null;
}

interface WindowsContextValue {
  openSettings: (section?: SettingsSection) => void;
  openProfile: () => void;
  profile: ProfileBadge;
}

const WindowsContext = createContext<WindowsContextValue | null>(null);

interface Props {
  session: Session | null;
  openSettingsFirst: boolean; // the app was rebuilt for a new language, which is chosen in Settings
  children: ReactNode;
}

// Owns the two full-screen windows that replace the old Pace, DeskFocus and
// Settings tabs, so any tab's header (and the widget's link) can open them, and
// loads the account once for both the Profile window and the profile button.
export function WindowsProvider({ session, openSettingsFirst, children }: Props) {
  const account = useAccount(session);
  const photo = useProfilePhoto(session?.user.id);
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(openSettingsFirst ? "general" : null);
  const [profileOpen, setProfileOpen] = useState(false);

  const openSettings = useCallback((section: SettingsSection = "general") => {
    console.log("[useWindows] open settings", section);
    setProfileOpen(false);
    setSettingsSection(section);
  }, []);
  const openProfile = useCallback(() => {
    console.log("[useWindows] open profile");
    setSettingsSection(null);
    setProfileOpen(true);
  }, []);

  const initials = account.isSignedUp ? profileInitials(account.profile?.first_name, account.profile?.last_name) : null;
  const value = useMemo(
    () => ({ openSettings, openProfile, profile: { photoUri: photo.photoUri, initials } }),
    [openSettings, openProfile, photo.photoUri, initials]
  );

  return (
    <WindowsContext.Provider value={value}>
      {children}
      <SettingsWindow section={settingsSection} userId={session?.user.id} onClose={() => setSettingsSection(null)} />
      <ProfileWindow visible={profileOpen} account={account} photo={photo} onClose={() => setProfileOpen(false)} />
    </WindowsContext.Provider>
  );
}

// Opens the Settings or Profile window from anywhere inside WindowsProvider.
export function useWindows(): WindowsContextValue {
  const value = useContext(WindowsContext);
  if (!value) throw new Error("useWindows must be used inside WindowsProvider");
  return value;
}
