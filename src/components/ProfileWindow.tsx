import React, { useState } from "react";
import { Image, Modal, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { makeStyles } from "../hooks/useTheme";
import { useAccount } from "../hooks/useAccount";
import { usePro } from "../hooks/usePro";
import { useProfilePhoto } from "../hooks/useProfilePhoto";
import { DATA_SECTION_LABEL } from "../lib/accountCopy";
import { openExternalLink, PRIVACY_POLICY_URL, SUPPORT_URL } from "../lib/links";
import { PRO_SECTION_LABEL } from "../lib/proCopy";
import { profileInitials } from "../lib/profileBadge";
import { CHANGE_PHOTO_LABEL, CHOOSE_PHOTO_LABEL, PHOTO_PRIVACY_NOTE, REMOVE_PHOTO_LABEL } from "../lib/profileCopy";
import { CLOSE_LABEL, PROFILE_LABEL } from "../lib/windowCopy";
import { AccountCard } from "./AccountCard";
import { AccountSheet } from "./AccountSheet";
import { DataCard } from "./DataCard";
import { DeleteAccountSheet } from "./DeleteAccountSheet";
import { ProCard } from "./ProCard";
import { PaceSection } from "./profile/PaceSection";
import { t } from "../i18n";

interface Props {
  visible: boolean;
  account: ReturnType<typeof useAccount>;
  photo: ReturnType<typeof useProfilePhoto>;
  onClose: () => void;
}

const PHOTO_SIZE = 88;

// The Profile window, opened by the photo button on every tab: the photo (kept
// on this phone), the account, Pro, "Your pace" (the old Pace tab) and "Your
// data". Full screen over the tabs, so the profile never takes a tab of its own.
export function ProfileWindow({ visible, account, photo, onClose }: Props) {
  const styles = useStyles();
  const pro = usePro();
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  // A photo whose file can no longer be read shows the initials instead of a broken image.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = photo.photoUri !== null && photo.photoUri !== failedUri;
  const profile = account.isSignedUp ? account.profile : null;
  const initials = profileInitials(profile?.first_name, profile?.last_name);
  const name = profile ? `${profile.first_name} ${profile.last_name}`.trim() : "";

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.window}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {t(PROFILE_LABEL)}
          </Text>
          <TouchableOpacity onPress={onClose} accessibilityRole="button" style={styles.close} hitSlop={8}>
            <Text style={styles.closeText}>{t(CLOSE_LABEL)}</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.photoBlock}>
            <View style={styles.photo}>
              {showPhoto ? (
                <Image
                  source={{ uri: photo.photoUri as string }}
                  style={styles.photoImage}
                  onError={() => setFailedUri(photo.photoUri)}
                  accessibilityIgnoresInvertColors
                />
              ) : initials ? (
                <Text style={styles.initials}>{initials}</Text>
              ) : null}
            </View>
            {name !== "" && <Text style={styles.name}>{name}</Text>}
            <View style={styles.photoActions}>
              <TouchableOpacity onPress={() => void photo.change()} disabled={photo.picking} accessibilityRole="button">
                <Text style={styles.photoAction}>{t(showPhoto ? CHANGE_PHOTO_LABEL : CHOOSE_PHOTO_LABEL)}</Text>
              </TouchableOpacity>
              {showPhoto && (
                <TouchableOpacity onPress={() => void photo.remove()} accessibilityRole="button">
                  <Text style={styles.photoAction}>{t(REMOVE_PHOTO_LABEL)}</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.photoNote}>{t(PHOTO_PRIVACY_NOTE)}</Text>
          </View>

          <Text style={styles.sectionLabel}>{t("ACCOUNT")}</Text>
          <AccountCard
            isSignedUp={account.isSignedUp}
            email={account.email}
            profile={account.profile}
            busy={account.busy}
            errorMessage={account.cardError}
            onOpen={(mode) => {
              account.open(mode);
              setAccountSheetOpen(true);
            }}
            onChangeMarketingOptIn={account.changeMarketingOptIn}
            onSignOut={account.signOut}
          />

          {pro.storeAvailable && (
            <>
              <Text style={styles.sectionLabel}>{PRO_SECTION_LABEL}</Text>
              <ProCard
                status={pro.status}
                restoring={pro.paywall.restoring}
                message={pro.paywall.visible ? null : pro.paywall.message}
                onSeePlans={() => pro.openPaywall()}
                onRestore={() => void pro.restore()}
                onManage={pro.manageSubscription}
              />
            </>
          )}

          <PaceSection />

          <Text style={styles.sectionLabel}>{t(DATA_SECTION_LABEL)}</Text>
          <DataCard
            hasAccount={account.isSignedUp}
            busy={account.busy}
            onOpenPrivacyPolicy={() => openExternalLink(PRIVACY_POLICY_URL)}
            onOpenSupport={() => openExternalLink(SUPPORT_URL)}
            onDelete={account.openDeletion}
          />
        </ScrollView>

        <AccountSheet
          visible={accountSheetOpen}
          state={account.state}
          profileFirstName={account.profile?.first_name ?? null}
          resending={account.busy}
          appleAvailable={account.appleAvailable}
          onChangeField={account.setField}
          onChangeMarketingOptIn={account.setMarketingOptIn}
          onChangeCode={account.setCode}
          onChangeMode={account.setMode}
          onSubmit={account.submit}
          onVerify={account.verify}
          onContinueWithApple={account.continueWithApple}
          onResendCode={account.resendCode}
          onEditEmail={account.editEmail}
          onOpenPrivacyPolicy={() => openExternalLink(PRIVACY_POLICY_URL)}
          onClose={() => setAccountSheetOpen(false)}
        />
        <DeleteAccountSheet state={account.deletion} onConfirm={account.confirmDeletion} onClose={account.closeDeletion} />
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
    paddingBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  photoBlock: {
    alignItems: "center",
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.sm,
  },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: PHOTO_SIZE / 2,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoImage: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
  },
  initials: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.title.fontSize,
    fontWeight: "700",
  },
  name: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.headline.fontSize,
    fontWeight: "700",
    marginTop: theme.spacing.xs,
  },
  photoActions: {
    flexDirection: "row",
    gap: theme.spacing.lg,
    marginTop: theme.spacing.xs,
  },
  photoAction: {
    color: theme.colors.accent,
    fontSize: theme.typography.subhead.fontSize,
    fontWeight: "600",
  },
  photoNote: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.caption.fontSize,
  },
  sectionLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.eyebrow.fontSize,
    fontWeight: theme.typography.eyebrow.fontWeight,
    letterSpacing: theme.typography.eyebrow.letterSpacing,
    marginTop: theme.spacing.sm,
    marginBottom: -theme.spacing.xs,
  },
}));
