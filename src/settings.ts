import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemeMode } from './theme';

export type WebClient = 'a' | 'k';

/** How long Vela stays unlocked after coming back from the background. */
export type LockDelay =
  | 'instant'
  | 'thirtySeconds'
  | 'oneMinute'
  | 'fiveMinutes'
  | 'never';

/** Multiplier applied to every piece of native shell text. */
export type TextScale = 'small' | 'default' | 'large' | 'extraLarge';

/**
 * `auto` follows the device's reduce-motion setting, `reduced` forces it on and
 * `full` forces every animation back on.
 */
export type MotionPreference = 'auto' | 'full' | 'reduced';

export type ChatDensity = 'comfortable' | 'compact';

export type Settings = {
  onboarded: boolean;
  theme: ThemeMode;
  client: WebClient;
  desktopMode: boolean;
  /** Widen the layout automatically on tablets and large screens. */
  autoDesktopMode: boolean;
  openLinksExternally: boolean;
  biometrics: boolean;
  syncTheme: boolean;
  velaAccent: boolean;
  /** Accent used by the shell and, when `velaAccent` is on, by Telegram Web. */
  accent: string;
  lockDelay: LockDelay;
  textScale: TextScale;
  motion: MotionPreference;
  /** Percent, 80–140. Applied to Telegram Web chat text (experimental). */
  chatFontScale: number;
  chatDensity: ChatDensity;
  showUnreadCount: boolean;
  autoSaveDownloads: boolean;
  /** Empty string means "use the selected web client's home". */
  startUrl: string;
};

const STORAGE_KEY = '@vela/settings/v1';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  theme: 'dark',
  client: 'a',
  desktopMode: false,
  autoDesktopMode: true,
  openLinksExternally: true,
  biometrics: false,
  syncTheme: true,
  velaAccent: true,
  accent: '#4C93FF',
  lockDelay: 'oneMinute',
  textScale: 'default',
  motion: 'auto',
  chatFontScale: 100,
  chatDensity: 'comfortable',
  showUnreadCount: true,
  autoSaveDownloads: false,
  startUrl: '',
};

/* -------------------------------------------------------------------------- */
/* Option tables used by the settings UI                                      */
/* -------------------------------------------------------------------------- */

export const THEMES: ThemeMode[] = ['system', 'light', 'dark'];

export const LOCK_DELAYS: {
  value: LockDelay;
  label: string;
  /** Milliseconds away from the foreground before relocking. `-1` = never. */
  ms: number;
}[] = [
  { value: 'instant', label: 'Now', ms: 0 },
  { value: 'thirtySeconds', label: '30s', ms: 30_000 },
  { value: 'oneMinute', label: '1 min', ms: 60_000 },
  { value: 'fiveMinutes', label: '5 min', ms: 300_000 },
  { value: 'never', label: 'Never', ms: -1 },
];

export const TEXT_SCALES: { value: TextScale; label: string; factor: number }[] =
  [
    { value: 'small', label: 'S', factor: 0.9 },
    { value: 'default', label: 'M', factor: 1 },
    { value: 'large', label: 'L', factor: 1.12 },
    { value: 'extraLarge', label: 'XL', factor: 1.25 },
  ];

export const MOTION_PREFERENCES: {
  value: MotionPreference;
  label: string;
}[] = [
  { value: 'auto', label: 'System' },
  { value: 'full', label: 'Full' },
  { value: 'reduced', label: 'Reduced' },
];

export const CHAT_DENSITIES: { value: ChatDensity; label: string }[] = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
];

export function lockDelayMs(delay: LockDelay): number {
  return LOCK_DELAYS.find((option) => option.value === delay)?.ms ?? 60_000;
}

export function textScaleFactor(scale: TextScale): number {
  return TEXT_SCALES.find((option) => option.value === scale)?.factor ?? 1;
}

/* -------------------------------------------------------------------------- */
/* Loading                                                                    */
/* -------------------------------------------------------------------------- */

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function oneOf<T extends string>(values: readonly T[]) {
  return (value: unknown): value is T =>
    typeof value === 'string' && (values as readonly string[]).includes(value);
}

const isTheme = oneOf(THEMES);
const isClient = oneOf(['a', 'k'] as const);
const isLockDelay = oneOf(
  LOCK_DELAYS.map((option) => option.value) as LockDelay[],
);
const isTextScale = oneOf(
  TEXT_SCALES.map((option) => option.value) as TextScale[],
);
const isMotion = oneOf(
  MOTION_PREFERENCES.map((option) => option.value) as MotionPreference[],
);
const isDensity = oneOf(
  CHAT_DENSITIES.map((option) => option.value) as ChatDensity[],
);

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value);
}

/** Percent between `min` and `max`, clamped. Non-numbers fall back. */
function percent(value: unknown, fallback: number, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function urlString(value: unknown, fallback: string) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? trimmed
      : fallback;
  } catch {
    return fallback;
  }
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const defaults = DEFAULT_SETTINGS;
    const pick = <T>(value: unknown, guard: (v: unknown) => v is T, fallback: T) =>
      guard(value) ? value : fallback;

    return {
      onboarded: pick(parsed.onboarded, isBoolean, defaults.onboarded),
      theme: pick(parsed.theme, isTheme, defaults.theme),
      client: pick(parsed.client, isClient, defaults.client),
      desktopMode: pick(parsed.desktopMode, isBoolean, defaults.desktopMode),
      autoDesktopMode: pick(
        parsed.autoDesktopMode,
        isBoolean,
        defaults.autoDesktopMode,
      ),
      openLinksExternally: pick(
        parsed.openLinksExternally,
        isBoolean,
        defaults.openLinksExternally,
      ),
      biometrics: pick(parsed.biometrics, isBoolean, defaults.biometrics),
      syncTheme: pick(parsed.syncTheme, isBoolean, defaults.syncTheme),
      velaAccent: pick(parsed.velaAccent, isBoolean, defaults.velaAccent),
      accent: pick(parsed.accent, isHexColor, defaults.accent),
      lockDelay: pick(parsed.lockDelay, isLockDelay, defaults.lockDelay),
      textScale: pick(parsed.textScale, isTextScale, defaults.textScale),
      motion: pick(parsed.motion, isMotion, defaults.motion),
      chatFontScale: percent(
        parsed.chatFontScale,
        defaults.chatFontScale,
        80,
        140,
      ),
      chatDensity: pick(parsed.chatDensity, isDensity, defaults.chatDensity),
      showUnreadCount: pick(
        parsed.showUnreadCount,
        isBoolean,
        defaults.showUnreadCount,
      ),
      autoSaveDownloads: pick(
        parsed.autoSaveDownloads,
        isBoolean,
        defaults.autoSaveDownloads,
      ),
      startUrl: urlString(parsed.startUrl, defaults.startUrl),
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