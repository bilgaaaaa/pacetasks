import { useCallback, useEffect, useState } from "react";
import { clearProfilePhoto, loadProfilePhoto, pickProfilePhoto } from "../lib/profilePhoto";

// The profile photo for the profile button and the Profile window. It is read
// again whenever the user changes, so after signing out or deleting the data
// (which remove it) the old photo never lingers on screen.
export function useProfilePhoto(userId: string | undefined) {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let active = true;
    loadProfilePhoto().then((uri) => {
      if (active) setPhotoUri(uri);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const change = useCallback(async () => {
    if (picking) return;
    setPicking(true);
    try {
      const uri = await pickProfilePhoto();
      if (uri) setPhotoUri(uri);
    } catch (e) {
      console.warn("[useProfilePhoto] picking a photo failed", e);
    } finally {
      setPicking(false);
    }
  }, [picking]);

  const remove = useCallback(async () => {
    await clearProfilePhoto();
    setPhotoUri(null);
  }, []);

  return { photoUri, picking, change, remove };
}
