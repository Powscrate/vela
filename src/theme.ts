import { useColorScheme } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export type Palette = {
  scheme: ColorScheme;
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  surfaceStrong: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  gradient: readonly [string, string, string];
};

/* -------------------------------------------------------------------------- */
/* Colour helpers                                                             */
/* -------------------------------------------------------------------------- */

function parseHex(value: string): [number, number, number] | null {
  let hex = value.trim().replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((char) => char + char)
      .join('');
  }
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const channel = (value: number) =>
    Math.min(255, Math.max(0, Math.round(value)))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

export function hexToRgba(value: string, alpha: number): string {
  const rgb = parseHex(value);
  if (!rgb) return value;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function hexToHsl(value: string): [number, number, number] | null {
  const rgb = parseHex(value);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((channel) => channel / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const luminance = (max + min) / 2;

  if (delta === 0) return [0, 0, luminance];

  const saturation =
    delta / (1 - Math.abs(2 * luminance - 1)) as number;

  let hue: number;
  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);
  if (hue < 0) hue += 360;

  return [hue, saturation, luminance];
}

function hslToHex(hue: number, saturation: number, luminance: number): string {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.max(0, Math.min(1, saturation));
  const l = Math.max(0, Math.min(1, luminance));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const segment = Math.floor(h / 60) % 6;
  const rgb: [number, number, number] =
    segment === 0
      ? [c, x, 0]
      : segment === 1
        ? [x, c, 0]
        : segment === 2
          ? [0, c, x]
          : segment === 3
            ? [0, x, c]
            : segment === 4
              ? [x, 0, c]
              : [c, 0, x];
  return toHex(
    (rgb[0] + m) * 255,
    (rgb[1] + m) * 255,
    (rgb[2] + m) * 255,
  );
}

/* -------------------------------------------------------------------------- */
/* Accent swatches                                                            */
/* -------------------------------------------------------------------------- */

export type AccentSwatch = { id: string; label: string; hex: string };

/** The first entry is the colour Vela shipped with; it reproduces the old look. */
export const ACCENTS: AccentSwatch[] = [
  { id: 'vela', label: 'Vela', hex: '#4C93FF' },
  { id: 'sky', label: 'Sky', hex: '#2BB3FF' },
  { id: 'violet', label: 'Violet', hex: '#9B5CFF' },
  { id: 'mint', label: 'Mint', hex: '#22C58B' },
  { id: 'amber', label: 'Amber', hex: '#E8A33D' },
  { id: 'rose', label: 'Rose', hex: '#F2617A' },
  { id: 'slate', label: 'Slate', hex: '#8DA2C0' },
];

export function isAccent(value: string): boolean {
  return ACCENTS.some((swatch) => swatch.hex.toLowerCase() === value.toLowerCase());
}

/* -------------------------------------------------------------------------- */
/* Palettes                                                                   */
/* -------------------------------------------------------------------------- */

const NEUTRALS: Record<ColorScheme, Omit<Palette, 'accent' | 'accentSoft' | 'gradient'>> = {
  dark: {
    scheme: 'dark',
    bg: '#070B12',
    bgElevated: '#0B111B',
    surface: '#101825',
    surfaceAlt: '#16202F',
    surfaceStrong: '#1D293B',
    border: 'rgba(255,255,255,0.08)',
    borderStrong: 'rgba(255,255,255,0.15)',
    text: '#F2F6FC',
    textSecondary: '#9BA8BC',
    textMuted: '#68758A',
    success: '#3ED598',
    warning: '#F5B544',
    danger: '#FF7272',
    dangerSoft: 'rgba(255,114,114,0.12)',
    overlay: 'rgba(3,6,12,0.72)',
  },
  light: {
    scheme: 'light',
    bg: '#F3F6FB',
    bgElevated: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#ECF1F8',
    surfaceStrong: '#E1E9F4',
    border: 'rgba(9,20,40,0.08)',
    borderStrong: 'rgba(9,20,40,0.16)',
    text: '#0B1220',
    textSecondary: '#57637A',
    textMuted: '#8591A5',
    success: '#14A870',
    warning: '#C98A12',
    danger: '#E25050',
    dangerSoft: 'rgba(226,80,80,0.10)',
    overlay: 'rgba(12,22,38,0.42)',
  },
};

/** Hue offsets that turn one accent into Vela's cyan→blue→violet ramp. */
const GRADIENT_HUES = [-16, 12, 48] as const;

/**
 * Builds a palette for `scheme` from a single accent colour. Neutrals are
 * shared; only the accent, its soft tint and the gradient are derived, so the
 * default accent reproduces the palette Vela shipped with.
 */
export function buildPalette(
  scheme: ColorScheme,
  accentInput: string,
): Palette {
  const neutral = NEUTRALS[scheme];
  const raw = parseHex(accentInput) ? accentInput : '#4C93FF';
  const isDark = scheme === 'dark';

  const hsl = hexToHsl(raw);

  // Light mode deepens and saturates the accent so it stays legible on white.
  const accent =
    isDark || !hsl
      ? raw
      : hslToHex(hsl[0], Math.min(1, hsl[1] * 1.1), hsl[2] - 0.06);
  const gradient: [string, string, string] = hsl
    ? ([
        hslToHex(
          hsl[0] + GRADIENT_HUES[0],
          Math.min(1, hsl[1] * 1.02),
          Math.max(0.42, hsl[2] - 0.05),
        ),
        hslToHex(hsl[0] + GRADIENT_HUES[1], hsl[1], hsl[2]),
        hslToHex(
          hsl[0] + GRADIENT_HUES[2],
          Math.min(1, hsl[1] * 0.98),
          Math.min(0.78, hsl[2] + 0.03),
        ),
      ] as [string, string, string])
    : ['#2BB3FF', '#4C6FFF', '#9B5CFF'];

  return {
    ...neutral,
    accent,
    accentSoft: hexToRgba(accent, isDark ? 0.14 : 0.1),
    gradient,
  };
}

export const palettes: Record<ColorScheme, Palette> = {
  dark: buildPalette('dark', '#4C93FF'),
  light: buildPalette('light', '#4C93FF'),
};

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export function resolveScheme(
  mode: ThemeMode,
  system: ColorScheme | null | undefined,
): ColorScheme {
  if (mode === 'system') return system === 'light' ? 'light' : 'dark';
  return mode;
}

/** Resolves the shell palette for a theme mode and accent colour. */
export function usePalette(mode: ThemeMode, accent = '#4C93FF'): Palette {
  const system = useColorScheme();
  return buildPalette(resolveScheme(mode, system), accent);
}