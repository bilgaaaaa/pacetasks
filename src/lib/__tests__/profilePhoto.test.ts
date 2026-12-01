// AsyncStorage and the file system are native: these tests keep both in memory.
const mockStorage = new Map<string, string>();
const mockFiles = new Set<string>();

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: async (key: string) => mockStorage.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    mockStorage.set(key, value);
  },
  removeItem: async (key: string) => {
    mockStorage.delete(key);
  },
}));

jest.mock("expo-file-system", () => ({
  Paths: { document: { uri: "file:///docs/" } },
  File: class {
    uri: string;
    constructor(directory: { uri: string }, name: string) {
      this.uri = directory.uri + name;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  },
}));

jest.mock("expo-image-picker", () => ({}));

import { clearProfilePhoto, loadProfilePhoto, PROFILE_PHOTO_STORAGE_KEY } from "../profilePhoto";

beforeEach(() => {
  mockStorage.clear();
  mockFiles.clear();
});

describe("profile photo", () => {
  it("loads the saved photo while its file is there", async () => {
    mockStorage.set(PROFILE_PHOTO_STORAGE_KEY, "profile-1.jpg");
    mockFiles.add("file:///docs/profile-1.jpg");
    expect(await loadProfilePhoto()).toBe("file:///docs/profile-1.jpg");
  });

  it("returns null when the file is gone, and forgets it", async () => {
    mockStorage.set(PROFILE_PHOTO_STORAGE_KEY, "profile-1.jpg");
    expect(await loadProfilePhoto()).toBeNull();
    expect(mockStorage.has(PROFILE_PHOTO_STORAGE_KEY)).toBe(false);
  });

  it("clearProfilePhoto removes the stored path and the file", async () => {
    mockStorage.set(PROFILE_PHOTO_STORAGE_KEY, "profile-1.jpg");
    mockFiles.add("file:///docs/profile-1.jpg");
    await clearProfilePhoto();
    expect(mockStorage.has(PROFILE_PHOTO_STORAGE_KEY)).toBe(false);
    expect(mockFiles.size).toBe(0);
    expect(await loadProfilePhoto()).toBeNull();
  });
});
