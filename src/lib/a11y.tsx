import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo } from 'react-native';

import { textScaleFactor, type Settings } from '../settings';

/* -------------------------------------------------------------------------- */
/* Text scaling                                                               */
/* -------------------------------------------------------------------------- */

const SCALABLE_KEYS = ['fontSize', 'lineHeight'] as const;

function scaleStyle<T>(style: T, factor: number): T {
  if (factor === 1 || !style || typeof style !== 'object') return style;

  if (Array.isArray(style)) {
    return style.map((entry) => scaleStyle(entry, factor)) as unknown as T;
  }

  const record = style as Record<string, unknown>;
  let changed = false;
  const next: Record<string, unknown> = { ...record };

  // Only the top level is touched: nested values such as `shadowOffset` are
  // layout data, not typography.
  for (const key of SCALABLE_KEYS) {
    const value = record[key];
    if (typeof value === 'number') {
      next[key] = Math.round(value * factor * 10) / 10;
      changed = true;
    }
  }

  return (changed ? next : record) as unknown as T;
}

/**
 * Multiplies every `fontSize` / `lineHeight` in a `StyleSheet` by `factor`.
 *
 * Existing module-level style sheets stay exactly as they are written: a
 * component just memoises a scaled copy of them.
 */
export function scaleStyles<T>(styles: T, factor: number): T {
  if (factor === 1 || !styles || typeof styles !== 'object') return styles;
  if (Array.isArray(styles)) {
    return styles.map((entry) => scaleStyle(entry, factor)) as unknown as T;
  }

  const source = styles as Record<string, unknown>;
  const next: Record<string, unknown> = {};
  let changed = false;

  for (const [key, value] of Object.entries(source)) {
    const scaled = scaleStyle(value, factor);
    if (scaled !== value) changed = true;
    next[key] = scaled;
  }

  return (changed ? next : styles) as unknown as T;
}

const TextScaleContext = createContext(1);

export function TextScaleProvider({
  factor,
  children,
}: {
  factor: number;
  children: ReactNode;
}) {
  return (
    <TextScaleContext.Provider value={factor}>
      {children}
    </TextScaleContext.Provider>
  );
}

/** Returns a memoised, font-scaled copy of a module-level style sheet. */
export function useScaledStyles<T>(styles: T): T {
  const factor = useContext(TextScaleContext);
  return useMemo(() => scaleStyles(styles, factor), [styles, factor]);
}

export function useTextScaleFactor(settings: Settings): number {
  return textScaleFactor(settings.textScale);
}

/* -------------------------------------------------------------------------- */
/* Reduce motion                                                              */
/* -------------------------------------------------------------------------- */

export function useSystemReduceMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduced(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setReduced(enabled);
      },
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

/** Resolves the user's motion preference against the device setting. */
export function useReducedMotion(settings: Settings): boolean {
  const system = useSystemReduceMotion();
  if (settings.motion === 'full') return false;
  if (settings.motion === 'reduced') return true;
  return system;
}