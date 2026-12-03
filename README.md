# Vela

A polished mobile shell around the official **Telegram Web** client, built with
Expo and React Native. No API keys, no paid Telegram subscription — Vela loads
`web.telegram.org` in a native WebView and wraps it in a fast, dark-first app
shell.

> Vela is an unofficial project. It is not affiliated with Telegram Messenger
> LLP. Your Telegram account and messages stay on Telegram's servers.

## What you get

- **Native shell** — branded top bar, connection status, loading splash, error
  and offline states, and Android back handling.
- **Telegram Web A / K switch** — use the newer Web A client or classic Web K
  from the settings sheet.
- **Onboarding** — a short, animated welcome screen with an honest explanation
  of how Vela works.
- **Themes** — System, Light, and Dark for the Vela shell.
- **App lock** — optional Face ID / fingerprint lock with a privacy cover when
  the app is backgrounded.
- **Desktop layout toggle** — wider layout for tablets and large screens.
- **External links** — open in a clean in-app browser (or keep them inside
  Telegram Web), with `tg:`, `mailto:`, `tel:` and similar schemes handed to
  the operating system.
- **Session controls** — reload the web client, open the current page in your
  browser, or clear the local Telegram Web session.

## Run a live preview

Vela is a standard Expo project (SDK 58). You can preview it on a physical
phone with Expo Go or on an Android emulator / Waydroid without building an
APK.

```bash
cd vela
npm install
npx expo start
```

Then either:

- **Phone:** install Expo Go, scan the QR code from the terminal, and make sure
  the phone and computer are on the same network.
- **Different network:** `npx expo start --tunnel`
- **Android emulator or Waydroid:** `npx expo start --android`

The app opens in Expo Go. Sign in to Telegram inside Vela as you normally
would on the web (phone number + code, or QR code). The session is stored in
the WebView on that device.

### Add a phone over USB / adb

```bash
adb reverse tcp:8081 tcp:8081
npx expo start --localhost
```

## Build a real app

Vela uses continuous native generation, so there is no `android/` or `ios/`
folder to maintain. Configure everything in `app.json`, then build with EAS:

```bash
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
```

For local native builds:

```bash
npx expo run:android
npx expo run:ios
```

The Android package and iOS bundle identifier are both `com.vela.client`.
Change them in `app.json` before publishing your own build.

## Project layout

```text
App.tsx                        Root: settings, theme, biometric lock, sheets
src/
  components/
    UI.tsx                     Buttons, bottom sheet, rows, toggles, segmented
    Logo.tsx                   SVG paper-plane mark and wordmark
    AuroraBackdrop.tsx         Code-drawn gradient background
  lib/
    telegram.ts                Web URLs, injected bridge, link routing, sign-out
    haptics.ts                 Small haptic helpers
  screens/
    WelcomeScreen.tsx          Animated onboarding
    WebScreen.tsx              WebView shell, top bar, loading/error states
    SettingsSheet.tsx          Settings UI
    AboutSheet.tsx             Transparency and limitations
    LockScreens.tsx            Biometric lock overlay + privacy cover
  settings.ts                  Persisted settings schema and defaults
  theme.ts                     Palettes, fonts, System/Light/Dark resolution
scripts/generate-assets.py     Regenerates icon and splash assets (Pillow)
```

## How it works

Vela is intentionally a **thin native wrapper**, not a second Telegram client.
It loads the official web client in `react-native-webview`, injects a small
bridge at document start, and layers native UI around it:

- The bridge removes browser-ish artifacts, sets a mobile viewport, and routes
  outbound links to React Native.
- `App.tsx` owns settings, the theme, biometric unlock, and lifecycle privacy.
- `WebScreen.tsx` owns the WebView, boot splash, progress bar, offline banner,
  error recovery, and Android hardware back.
- Settings persist in `AsyncStorage` under `@vela/settings/v1`.

Because the account session lives in the WebView's storage, signing in once is
enough. Clearing app data or using "Sign out on this device" removes the local
session only; your Telegram account is untouched.

## Honest limitations

- **No background push notifications.** A WebView cannot reliably receive
  Telegram pushes while the app is closed. Keep the official Telegram app
  installed for alerts, or leave Vela open.
- **Web, not native.** Animations, media, calls, voice recording, and file
  uploads depend on Telegram Web and Android/iOS WebView support. Some native
  Telegram features may be missing or behave differently.
- **Telegram Web's own theme is separate.** Vela's theme styles the native
  shell. Change the chat area theme inside Telegram's settings if you want them
  to match.
- **Store review.** App stores may reject thin website wrappers (for example,
  Apple's guideline 4.2), and the Telegram name/logo is trademarked. Treat this
  as a personal build unless you have the rights and a review strategy.
- **Security.** The Telegram session is protected by the device and the
  optional biometric lock, but Vela does not add end-to-end encryption of its
  own. Telegram's encryption model still applies.

## Useful commands

```bash
npx expo start          # live preview
npx expo start --tunnel # preview across networks
npx expo run:android    # local native build
npx expo-doctor         # dependency / config checks
npx tsc --noEmit        # typecheck
npx expo lint           # lint
```

To regenerate the icon and splash assets:

```bash
python3 scripts/generate-assets.py
```

Requires Python 3 with Pillow.
