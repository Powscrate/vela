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

const dark: Palette = {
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
  accent: '#4C93FF',
  accentSoft: 'rgba(76,147,255,0.14)',
  success: '#3ED598',
  warning: '#F5B544',
  danger: '#FF7272',
  dangerSoft: 'rgba(255,114,114,0.12)',
  overlay: 'rgba(3,6,12,0.72)',
  gradient: ['#2BB3FF', '#4C6FFF', '#9B5CFF'],
};

const light: Palette = {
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
  accent: '#2F7DF6',
  accentSoft: 'rgba(47,125,246,0.10)',
  success: '#14A870',
  warning: '#C98A12',
  danger: '#E25050',
  dangerSoft: 'rgba(226,80,80,0.10)',
  overlay: 'rgba(12,22,38,0.42)',
  gradient: ['#2BB3FF', '#4C6FFF', '#9B5CFF'],
};

export const palettes: Record<ColorScheme, Palette> = { dark, light };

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

export function usePalette(mode: ThemeMode): Palette {
  const system = useColorScheme();
  return palettes[resolveScheme(mode, system)];
}
