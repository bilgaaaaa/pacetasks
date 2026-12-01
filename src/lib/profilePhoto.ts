import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

// The profile photo stays on this phone: it is picked from the library, copied
// into the app's documents and never uploaded. Only the file's name is
// remembered, because iOS can move the app's folder between updates.
export const PROFILE_PHOTO_STORAGE_KEY = "pacetasks.profilePhoto.v1";

const IS_WEB = Platform.OS === "web";
// The web demo has no documents folder: a picked photo lasts until the page reloads.
let webPhotoUri: string | null = null;

function photoFile(name: string): File {
  return new File(Paths.document, name);
}

async function storedName(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PROFILE_PHOTO_STORAGE_KEY);
  } catch (e) {
    console.warn("[profilePhoto] reading the saved photo failed", e);
    return null;
  }
}

function deleteFile(name: string): void {
  try {
    const file = photoFile(name);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn("[profilePhoto] deleting the old photo failed", e);
  }
}

// Lets the user pick a square photo from the library and keeps a copy on this
// phone. Resolves to the photo to show, or null when the user cancelled or it could not be saved.
export async function pickProfilePhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (result.canceled || result.assets.length === 0) return null;
  const pickedUri = result.assets[0].uri;
  if (IS_WEB) {
    webPhotoUri = pickedUri;
    return pickedUri;
  }
  try {
    // A new name each time, so the image cache never shows the previous photo.
    const name = `profile-${Date.now()}.jpg`;
    const target = photoFile(name);
    await new File(pickedUri).copy(target);
    const previous = await storedName();
    await AsyncStorage.setItem(PROFILE_PHOTO_STORAGE_KEY, name);
    if (previous && previous !== name) deleteFile(previous);
    console.log("[profilePhoto] photo saved");
    return target.uri;
  } catch (e) {
    console.warn("[profilePhoto] saving the photo failed", e);
    return null;
  }
}

// The saved photo, or null when there is none or its file is gone (then it is
// forgotten), so the profile button never shows a broken image.
export async function loadProfilePhoto(): Promise<string | null> {
  if (IS_WEB) return webPhotoUri;
  const name = await storedName();
  if (!name) return null;
  const file = photoFile(name);
  if (file.exists) return file.uri;
  console.warn("[profilePhoto] the saved photo is gone");
  await clearProfilePhoto();
  return null;
}

// Removes the photo and its file: "Remove photo", and "Delete my data", which must leave nothing of the user behind.
export async function clearProfilePhoto(): Promise<void> {
  webPhotoUri = null;
  if (IS_WEB) return;
  const name = await storedName();
  if (name) deleteFile(name);
  try {
    await AsyncStorage.removeItem(PROFILE_PHOTO_STORAGE_KEY);
  } catch (e) {
    console.warn("[profilePhoto] forgetting the photo failed", e);
  }
}
