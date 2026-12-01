import React, { useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { makeStyles } from "../hooks/useTheme";
import { PROFILE_LABEL } from "../lib/windowCopy";
import { t } from "../i18n";

interface Props {
  photoUri: string | null; // a file on this phone, chosen in the Profile window
  initials: string | null; // from the account's name; null for someone without an account
  onPress: () => void;
}

const SIZE = 36;

// The round button in every tab's header that opens the Profile window: the
// photo, else the initials, else a plain circle, so a signed-out user or a
// photo that can no longer be read never shows a broken image.
export function ProfileButton({ photoUri, initials, onPress }: Props) {
  const styles = useStyles();
  // A photo whose file went missing falls back to the initials instead of an empty frame.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showPhoto = photoUri !== null && photoUri !== failedUri;
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={t(PROFILE_LABEL)} hitSlop={6}>
      <View style={styles.circle}>
        {showPhoto ? (
          <Image source={{ uri: photoUri }} style={styles.photo} onError={() => setFailedUri(photoUri)} />
        ) : initials ? (
          <Text style={styles.initials} maxFontSizeMultiplier={1.2}>
            {initials}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const useStyles = makeStyles((theme) => ({
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photo: {
    width: SIZE,
    height: SIZE,
  },
  initials: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.footnote.fontSize,
    fontWeight: "700",
  },
}));
