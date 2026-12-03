#!/usr/bin/env node
/**
 * Dependency-free tests for Vela's pure logic.
 *
 * The modules under test have no native dependencies, so they are compiled with
 * the project's own TypeScript and required directly — no test runner, no
 * mocks of React. Run with `npm test`.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const Module = require('module');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'vela-logic-'));
const MODULES = [
  'src/lib/telegram.ts',
  'src/lib/webTheme.ts',
  'src/lib/diagnostics.ts',
  'src/lib/a11y.tsx',
  'src/settings.ts',
];

execSync(
  `npx tsc ${MODULES.join(' ')} --ignoreConfig --outDir ${JSON.stringify(OUT)} ` +
    '--module commonjs --target es2020 --skipLibCheck ' +
    '--moduleResolution bundler --jsx react-jsx',
  { cwd: REPO, stdio: 'inherit' },
);

// Lets the compiled output resolve `react` from the project's own install.
fs.symlinkSync(
  path.join(REPO, 'node_modules'),
  path.join(OUT, 'node_modules'),
  'dir',
);

const store = new Map();
const originalLoad = Module._load;
Module._load = function (request) {
  if (request === 'react-native') {
    return {
      AccessibilityInfo: {
        isReduceMotionEnabled: async () => false,
        addEventListener: () => ({ remove() {} }),
      },
      useColorScheme: () => 'dark',
    };
  }
  if (request === '@react-native-async-storage/async-storage') {
    return {
      __esModule: true,
      default: {
        getItem: async (key) => (store.has(key) ? store.get(key) : null),
        setItem: async (key, value) => void store.set(key, value),
      },
    };
  }
  return originalLoad.apply(this, arguments);
};

const telegram = require(path.join(OUT, 'lib/telegram.js'));
const webTheme = require(path.join(OUT, 'lib/webTheme.js'));
const diagnostics = require(path.join(OUT, 'lib/diagnostics.js'));
const { scaleStyles } = require(path.join(OUT, 'lib/a11y.js'));
const settings = require(path.join(OUT, 'settings.js'));

let failures = 0;
let checks = 0;

function check(name, actual, expected) {
  checks++;
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures++;
    console.log(`FAIL  ${name}`);
    console.log(`        expected: ${JSON.stringify(expected)}`);
    console.log(`        actual:   ${JSON.stringify(actual)}`);
  }
}

function section(title) {
  console.log(`\n${title}`);
}

/* -------------------------------------------------------------------------- */

section('telegramLinkToWebUrl');
check('username link', telegram.telegramLinkToWebUrl('https://t.me/durov', 'a'), 'https://web.telegram.org/a/#durov');
check('private invite', telegram.telegramLinkToWebUrl('https://t.me/+AbCdEf123', 'a'), 'https://web.telegram.org/a/#/joinchat/AbCdEf123');
check('joinchat path', telegram.telegramLinkToWebUrl('https://t.me/joinchat/AbCdEf', 'a'), 'https://web.telegram.org/a/#/joinchat/AbCdEf');
check('tg://resolve', telegram.telegramLinkToWebUrl('tg://resolve?domain=telegram', 'a'), 'https://web.telegram.org/a/#telegram');
check('tg://joinchat', telegram.telegramLinkToWebUrl('tg://joinchat/XYZ', 'a'), 'https://web.telegram.org/a/#/joinchat/XYZ');
check('web url passthrough', telegram.telegramLinkToWebUrl('https://web.telegram.org/k/#-100123', 'a'), 'https://web.telegram.org/k/#-100123');
check('non-telegram host', telegram.telegramLinkToWebUrl('https://example.com/x', 'a'), null);
check('telegram.org is not a share host', telegram.telegramLinkToWebUrl('https://telegram.org/blog', 'a'), null);
check('bare t.me', telegram.telegramLinkToWebUrl('https://t.me/', 'a'), null);
check('garbage', telegram.telegramLinkToWebUrl('not a url', 'a'), null);
check('Web K target', telegram.telegramLinkToWebUrl('https://t.me/durov', 'k'), 'https://web.telegram.org/k/#durov');

section('webClientUrl');
check('default', telegram.webClientUrl('a'), 'https://web.telegram.org/a/');
check('custom start page wins', telegram.webClientUrl('a', 'https://web.telegram.org/k/#f123'), 'https://web.telegram.org/k/#f123');
check('blank start page ignored', telegram.webClientUrl('k', '   '), 'https://web.telegram.org/k/');

section('buildThemeCss');
const baseTheme = {
  client: 'a',
  scheme: 'dark',
  accent: '#4C93FF',
  syncTheme: true,
  velaAccent: true,
  chatFontScale: 100,
  chatDensity: 'comfortable',
};
const plainCss = webTheme.buildThemeCss(baseTheme);
check('starts with :root', plainCss.startsWith(':root{'), true);
check('no cosmetics by default', plainCss.includes('.message-text'), false);
check('accent var present', plainCss.includes('--color-primary:#4C93FF'), true);
check(
  'font scale emits a rule',
  webTheme.buildThemeCss({ ...baseTheme, chatFontScale: 125 }).includes('font-size:calc(1em * 1.25)!important'),
  true,
);
check(
  'compact emits line-height',
  webTheme.buildThemeCss({ ...baseTheme, chatDensity: 'compact' }).includes('line-height:1.3!important'),
  true,
);
check(
  'both rules together',
  webTheme
    .buildThemeCss({ ...baseTheme, chatFontScale: 90, chatDensity: 'compact' })
    .includes('0.90'),
  true,
);

section('diagnostics');
check('empty at start', diagnostics.getEntries().length, 0);
diagnostics.logError('test', new Error('boom'));
diagnostics.logWarning('test2', 'a string');
check('two entries', diagnostics.getEntries().length, 2);
check('message captured', diagnostics.getEntries()[0].message, 'boom');
check('formatted contains message', diagnostics.formatEntries().includes('boom'), true);
diagnostics.clearEntries();
check('cleared', diagnostics.getEntries().length, 0);
check('empty format', diagnostics.formatEntries(), 'No problems recorded in this session.');

section('scaleStyles');
const sheet = {
  title: { fontSize: 24, lineHeight: 30, color: '#fff', shadowOffset: { width: 0, height: 10 } },
  row: { flexDirection: 'row', padding: 8 },
};
check('factor 1 returns the same object', scaleStyles(sheet, 1), sheet);
const scaled = scaleStyles(sheet, 1.25);
check('fontSize scaled', scaled.title.fontSize, 30);
check('lineHeight scaled', scaled.title.lineHeight, 37.5);
check('colour untouched', scaled.title.color, '#fff');
check('shadowOffset untouched', scaled.title.shadowOffset, { width: 0, height: 10 });
check('style without fonts untouched', scaled.row, sheet.row);
check('original not mutated', sheet.title.fontSize, 24);
check('arrays are scaled', scaleStyles([{ fontSize: 20 }], 2), [{ fontSize: 40 }]);

section('loadSettings');
const KEY = '@vela/settings/v1';
const load = async (value) => {
  store.set(KEY, value);
  return settings.loadSettings();
};

(async () => {
  const missing = await settings.loadSettings();
  check('missing key -> defaults', missing.accent, '#4C93FF');
  check('default lock delay', missing.lockDelay, 'oneMinute');
  check('default chat font', missing.chatFontScale, 100);

  const valid = await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, accent: '#FF6B8A', textScale: 'large' }));
  check('valid accent kept', valid.accent, '#FF6B8A');
  check('valid textScale kept', valid.textScale, 'large');

  const badEnum = await load(
    JSON.stringify({ ...settings.DEFAULT_SETTINGS, textScale: 'gigantic', lockDelay: 'forever', motion: 42 }),
  );
  check('bad textScale -> default', badEnum.textScale, 'default');
  check('bad lockDelay -> default', badEnum.lockDelay, 'oneMinute');
  check('bad motion -> default', badEnum.motion, 'auto');

  const badAccent = await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, accent: 'javascript:alert(1)' }));
  check('bad accent -> default', badAccent.accent, '#4C93FF');

  check('chatFontScale clamped high', (await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, chatFontScale: 900 }))).chatFontScale, 140);
  check('chatFontScale clamped low', (await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, chatFontScale: -5 }))).chatFontScale, 80);
  check('non-number font -> default', (await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, chatFontScale: 'huge' }))).chatFontScale, 100);

  check('javascript: startUrl rejected', (await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, startUrl: 'javascript:alert(1)' }))).startUrl, '');
  check('https startUrl kept', (await load(JSON.stringify({ ...settings.DEFAULT_SETTINGS, startUrl: 'https://web.telegram.org/k/#f9' }))).startUrl, 'https://web.telegram.org/k/#f9');

  check('corrupt JSON -> defaults', (await load('{not json')).theme, 'dark');
  const partial = await load(JSON.stringify({ onboarded: true }));
  check('partial object fills defaults', partial.onboarded, true);
  check('partial object keeps accent default', partial.accent, '#4C93FF');

  section('option tables');
  check('lockDelayMs instant', settings.lockDelayMs('instant'), 0);
  check('lockDelayMs never', settings.lockDelayMs('never'), -1);
  check('textScaleFactor default', settings.textScaleFactor('default'), 1);
  check('textScaleFactor XL', settings.textScaleFactor('extraLarge'), 1.25);
  check(
    'every lock delay resolves',
    settings.LOCK_DELAYS.every((option) => typeof settings.lockDelayMs(option.value) === 'number'),
    true,
  );

  fs.rmSync(OUT, { recursive: true, force: true });
  console.log(
    `\n${checks - failures}/${checks} checks passed` + (failures ? ` — ${failures} FAILURE(S)` : ''),
  );
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  console.error('TEST RUN FAILED', error);
  process.exit(1);
});