import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemeMode } from './theme';

export type WebClient = 'a' | 'k';

export type Settings = {
  onboarded: boolean;
  theme: ThemeMode;
  client: WebClient;
  desktopMode: boolean;
  openLinksExternally: boolean;
  biometrics: boolean;
  syncTheme: boolean;
  velaAccent: boolean;
};

const STORAGE_KEY = '@vela/settings/v1';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  theme: 'dark',
  client: 'a',
  desktopMode: false,
  openLinksExternally: true,
  biometrics: false,
  syncTheme: true,
  velaAccent: true,
};

const THEMES: ThemeMode[] = ['system', 'light', 'dark'];

function isTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && THEMES.includes(value as ThemeMode);
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      onboarded:
        typeof parsed.onboarded === 'boolean'
          ? parsed.onboarded
          : DEFAULT_SETTINGS.onboarded,
      theme: isTheme(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
      client:
        parsed.client === 'k' || parsed.client === 'a'
          ? parsed.client
          : DEFAULT_SETTINGS.client,
      desktopMode:
        typeof parsed.desktopMode === 'boolean'
          ? parsed.desktopMode
          : DEFAULT_SETTINGS.desktopMode,
      openLinksExternally:
        typeof parsed.openLinksExternally === 'boolean'
          ? parsed.openLinksExternally
          : DEFAULT_SETTINGS.openLinksExternally,
      biometrics:
        typeof parsed.biometrics === 'boolean'
          ? parsed.biometrics
          : DEFAULT_SETTINGS.biometrics,
      syncTheme:
        typeof parsed.syncTheme === 'boolean'
          ? parsed.syncTheme
          : DEFAULT_SETTINGS.syncTheme,
      velaAccent:
        typeof parsed.velaAccent === 'boolean'
          ? parsed.velaAccent
          : DEFAULT_SETTINGS.velaAccent,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Settings are a nice-to-have; never break the app over storage.
  }
}
