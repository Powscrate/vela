import type { ChatDensity, WebClient } from '../settings';
import type { ColorScheme } from '../theme';
import { A_DARK, A_LIGHT, K_DARK, K_LIGHT } from './webThemeMaps';

export type WebThemeOptions = {
  client: WebClient;
  scheme: ColorScheme;
  accent: string;
  syncTheme: boolean;
  velaAccent: boolean;
  /** Percent, 100 = Telegram's own size. */
  chatFontScale: number;
  chatDensity: ChatDensity;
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

function rgbTriplet(value: string): string {
  const rgb = parseHex(value);
  return rgb ? rgb.join(',') : '76,147,255';
}

function rgba(value: string, alpha: number): string {
  const rgb = parseHex(value);
  if (!rgb) return value;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/** Mixes `base` towards `target` by `amount` (0–1). */
function mix(base: string, target: string, amount: number): string {
  const a = parseHex(base);
  const b = parseHex(target);
  if (!a || !b) return base;
  const t = Math.max(0, Math.min(1, amount));
  const channels = a.map((channel, index) =>
    Math.round(channel * (1 - t) + b[index] * t),
  );
  return `#${channels
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

function withAlpha(value: string, alphaHex: string): string {
  return parseHex(value) ? `${value}${alphaHex}` : value;
}

/* -------------------------------------------------------------------------- */
/* Accent palettes                                                            */
/* -------------------------------------------------------------------------- */

type Bubble = {
  background: string;
  selected: string;
  text: string;
  meta: string;
  link: string;
  reaction: string;
};

const BUBBLE: Record<ColorScheme, Bubble> = {
  light: {
    background: '#D8E8FF',
    selected: '#C4DBFF',
    text: '#08203F',
    meta: '#3F608A',
    link: '#1A5BB8',
    reaction: '#C9E0FF',
  },
  dark: {
    background: '#3567C7',
    selected: '#2C59AD',
    text: '#FFFFFF',
    meta: 'rgba(255, 255, 255, 0.76)',
    link: '#FFFFFF',
    reaction: '#3E6FC0',
  },
};

function kAccent(scheme: ColorScheme, accent: string): Record<string, string> {
  const bubble = BUBBLE[scheme];
  const filledMessageOut =
    scheme === 'dark'
      ? mix(bubble.background, '#FFFFFF', 0.18)
      : mix(bubble.background, '#FFFFFF', 0.5);
  const filledPrimary =
    scheme === 'dark'
      ? mix(accent, '#212121', 0.84)
      : mix(accent, '#FFFFFF', 0.92);

  return {
    '--primary-color': accent,
    '--primary-color-rgb': rgbTriplet(accent),
    '--primary-button-color':
      scheme === 'dark' ? mix(accent, '#000000', 0.12) : accent,
    '--primary-text-color': '#FFFFFF',
    '--primary-text-color-rgb': '255,255,255',
    '--light-primary-color': rgba(accent, 0.08),
    '--light-filled-primary-color': filledPrimary,
    '--dark-primary-color': mix(accent, '#000000', 0.2),
    '--link-color': accent,
    '--saved-color': accent,
    '--light-filled-saved-color': mix(accent, '#FFFFFF', 0.42),

    '--message-out-background-color': bubble.background,
    '--message-out-background-color-rgb': rgbTriplet(bubble.background),
    '--light-filled-message-out-background-color':
      scheme === 'dark' ? bubble.background : filledMessageOut,
    '--message-out-primary-color': bubble.text,
    '--message-out-primary-color-rgb': rgbTriplet(bubble.text),
    '--light-filled-message-out-primary-color':
      scheme === 'dark'
        ? mix(bubble.background, '#FFFFFF', 0.35)
        : mix(bubble.background, bubble.text, 0.28),
    '--light-message-out-background-color':
      scheme === 'dark' ? rgba(accent, 1) : rgba(bubble.background, 0.12),
    '--light-message-out-primary-color': rgba(bubble.text, 0.08),
    '--dark-message-out-background-color': mix(bubble.background, '#000000', 0.12),

    // Telegram K draws a PNG gradient over outgoing bubbles. Vela uses a
    // solid brand colour instead, so every gradient hook is switched off.
    '--message-out-gradient': 'none',
    '--message-out-gradient-image-0': 'none',
    '--message-out-gradient-image-1': 'none',
    '--message-out-gradient-image-2': 'none',
    '--message-out-gradient-image-3': 'none',
    '--message-out-gradient-image-4': 'none',
    '--message-out-gradient-image-5': 'none',
    '--message-out-gradient-image-6': 'none',
    '--message-out-gradient-image-7': 'none',
    '--message-out-gradient-freeform': '0',
    '--message-out-gradient-rendering': 'auto',
    '--message-out-gradient-display': 'none',
    '--message-out-gradient-next-display': 'none',
    '--message-out-gradient-content-background': 'transparent',
    '--message-out-gradient-under': 'initial',
    '--message-out-gradient-light-primary-color': 'initial',
    '--message-out-gradient-solid-color': 'initial',
  };
}

function aAccent(scheme: ColorScheme, accent: string): Record<string, string> {
  const bubble = BUBBLE[scheme];
  const isDark = scheme === 'dark';

  return {
    '--color-primary': accent,
    '--color-primary-opacity': withAlpha(accent, '1E'),
    '--color-primary-opacity-hover': withAlpha(accent, '40'),
    '--color-primary-shade': mix(accent, '#000000', 0.12),
    '--color-primary-shade-darker': mix(accent, '#000000', 0.25),
    '--color-primary-tint': withAlpha(accent, '1A'),
    '--color-links': accent,
    '--color-active': accent,
    '--color-active-darker': mix(accent, '#000000', 0.18),
    '--color-chat-active': accent,
    '--color-chat-active-greyed': mix(accent, '#FFFFFF', 0.24),
    '--color-text-meta-colored': accent,
    '--color-code': isDark ? accent : mix(accent, '#000000', 0.22),
    '--color-message-reaction-chosen-hover': mix(accent, '#000000', 0.12),

    '--color-background-own': bubble.background,
    '--color-background-own-selected': bubble.selected,
    '--color-text-own': bubble.text,
    '--color-text-secondary-own': bubble.meta,
    '--color-message-meta-own': isDark
      ? 'rgba(255, 255, 255, 0.78)'
      : bubble.meta,
    '--color-own-links': bubble.link,
    '--color-accent-own': isDark ? '#FFFFFF' : bubble.link,
    '--color-code-own': bubble.link,
    '--color-code-own-bg': isDark
      ? 'rgba(0, 0, 0, 0.28)'
      : 'rgba(8, 32, 63, 0.07)',
    '--color-poll-check-own': isDark ? bubble.background : '#FFFFFF',
    '--color-voice-transcribe-button-own': mix(bubble.background, accent, 0.3),
    '--color-message-reaction-own': bubble.reaction,
    '--color-message-reaction-hover-own': mix(bubble.reaction, accent, 0.2),
    '--color-message-reaction-chosen-hover-own': mix(
      bubble.reaction,
      accent,
      0.35,
    ),
    '--color-reply-own-hover': mix(
      bubble.background,
      '#FFFFFF',
      isDark ? 0.12 : 0.2,
    ),
    '--color-reply-own-active': mix(
      bubble.background,
      '#FFFFFF',
      isDark ? 0.22 : 0.35,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/* CSS                                                                        */
/* -------------------------------------------------------------------------- */

function declarations(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `${name}:${value} !important;`)
    .join('');
}

/**
 * Optional typography overrides for the chat area.
 *
 * These selectors are Telegram Web's own class names. If a release renames them
 * the rules simply match nothing and the page is unaffected — which is why this
 * block stays opt-in and is only emitted once the user changes a setting.
 */
function cosmeticsCss(options: WebThemeOptions): string {
  const scale = options.chatFontScale / 100;
  const resized = Math.abs(scale - 1) >= 0.005;
  const compact = options.chatDensity === 'compact';
  if (!resized && !compact) return '';

  const selectors = '.message-text,.bubble-text,.text-content';
  const rules: string[] = [];

  if (resized) {
    // `1em` resolves against the parent, so this scales relative to whatever
    // size Telegram picked rather than hard-coding pixels.
    rules.push(
      `${selectors}{font-size:calc(1em * ${scale.toFixed(2)})!important}`,
    );
  }
  if (compact) {
    rules.push(`${selectors}{line-height:1.3!important}`);
  }

  return rules.join('');
}

export function buildThemeCss(options: WebThemeOptions): string {
  const base =
    options.client === 'k'
      ? options.scheme === 'dark'
        ? K_DARK
        : K_LIGHT
      : options.scheme === 'dark'
        ? A_DARK
        : A_LIGHT;

  const vars: Record<string, string> = {};
  if (options.syncTheme) Object.assign(vars, base);
  if (options.velaAccent) {
    Object.assign(
      vars,
      options.client === 'k'
        ? kAccent(options.scheme, options.accent)
        : aAccent(options.scheme, options.accent),
    );
  }

  let css = '';
  if (Object.keys(vars).length) {
    const colorScheme = options.syncTheme
      ? `color-scheme:${options.scheme} !important;`
      : '';
    css += `:root{${declarations(vars)}${colorScheme}}`;
  }

  css += cosmeticsCss(options);
  return css;
}

/* -------------------------------------------------------------------------- */
/* WebView runtime                                                            */
/* -------------------------------------------------------------------------- */

type RuntimeConfig = {
  client: WebClient;
  scheme: ColorScheme;
  syncTheme: boolean;
  css: string;
};

/**
 * Injected at document start and again whenever the shell theme changes.
 *
 * Telegram writes its palette as inline custom properties, so simply toggling
 * `.night` / `.theme-dark` does nothing. Vela overrides those properties with
 * `!important` rules and keeps Telegram's own theme class aligned through a
 * MutationObserver. Everything is local to the page: no Telegram setting is
 * read or written.
 */
export function webThemeScript(options: WebThemeOptions): string {
  const config: RuntimeConfig = {
    client: options.client,
    scheme: options.scheme,
    syncTheme: options.syncTheme,
    css: buildThemeCss(options),
  };

  return `
(function () {
  var cfg = ${JSON.stringify(config)};

  function boot() {
    var root = document.documentElement;
    if (!root) return false;

    var state = window.__VELA_THEME_STATE__;
    if (!state) state = window.__VELA_THEME_STATE__ = {};
    state.config = cfg;
    state.root = root;

    var head = document.head || root;
    var style = document.getElementById('vela-web-theme');
    if (cfg.css) {
      if (!style) {
        style = document.createElement('style');
        style.id = 'vela-web-theme';
      }
      if (style.textContent !== cfg.css) style.textContent = cfg.css;
      if (style.parentNode !== head) head.appendChild(style);
    } else if (style && style.parentNode) {
      style.parentNode.removeChild(style);
    }

    state.enforce = function () {
      var current = state.config;
      if (!current || !current.syncTheme) return;
      var dark = current.scheme === 'dark';
      var html = state.root;
      if (!html) return;
      if (current.client === 'k') {
        if (html.classList.contains('night') !== dark) {
          html.classList.toggle('night', dark);
        }
      } else {
        if (html.classList.contains('theme-dark') !== dark) {
          html.classList.toggle('theme-dark', dark);
        }
        if (html.classList.contains('theme-light') !== !dark) {
          html.classList.toggle('theme-light', !dark);
        }
      }
      var meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute('content', dark ? 'dark' : 'light');
    };

    state.actualScheme = function () {
      var html = state.root;
      if (!html) return null;
      var name =
        (state.config && state.config.client) === 'k'
          ? '--body-background-color'
          : '--color-background';
      var value = getComputedStyle(html).getPropertyValue(name).trim();
      var r = 0;
      var g = 0;
      var b = 0;
      var match = /^#([0-9a-f]{6})$/i.exec(value);
      if (match) {
        r = parseInt(match[1].slice(0, 2), 16);
        g = parseInt(match[1].slice(2, 4), 16);
        b = parseInt(match[1].slice(4, 6), 16);
      } else if ((match = /^#([0-9a-f]{3})$/i.exec(value))) {
        r = parseInt(match[1][0] + match[1][0], 16);
        g = parseInt(match[1][1] + match[1][1], 16);
        b = parseInt(match[1][2] + match[1][2], 16);
      } else if (
        (match = /^rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/i.exec(value))
      ) {
        r = parseInt(match[1], 10);
        g = parseInt(match[2], 10);
        b = parseInt(match[3], 10);
      } else {
        return null;
      }
      var luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      return luminance > 0.55 ? 'light' : 'dark';
    };

    if (cfg.syncTheme) {
      state.enforce();
      if (!state.observer) {
        state.observer = new MutationObserver(function () {
          if (state.enforce) state.enforce();
        });
        state.observer.observe(root, {
          attributes: true,
          attributeFilter: ['class'],
        });
      }
      state.applied = true;
    } else {
      if (state.observer) {
        state.observer.disconnect();
        state.observer = null;
      }
      if (state.applied) {
        var actual = state.actualScheme() || cfg.scheme;
        if (cfg.client === 'k') {
          state.root.classList.toggle('night', actual === 'dark');
        } else {
          state.root.classList.toggle('theme-dark', actual === 'dark');
          state.root.classList.toggle('theme-light', actual === 'light');
        }
        state.applied = false;
      }
    }

    return true;
  }

  if (!boot()) {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  }
})();
true;
`;
}
