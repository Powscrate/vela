import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import * as Linking from 'expo-linking';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Alert,
  AppState,
  Appearance,
  StyleSheet,
  View,
  type AppStateStatus,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  TextScaleProvider,
  useReducedMotion,
  useTextScaleFactor,
} from './src/lib/a11y';
import {
  clearEntries,
  getEntries,
  logError,
  subscribe,
} from './src/lib/diagnostics';
import { hapticSuccess, hapticWarning } from './src/lib/haptics';
import { telegramLinkToWebUrl, webClientUrl } from './src/lib/telegram';
import { AboutSheet } from './src/screens/AboutSheet';
import { DiagnosticsSheet } from './src/screens/DiagnosticsSheet';
import { LockOverlay, PrivacyCover } from './src/screens/LockScreens';
import { SettingsSheet } from './src/screens/SettingsSheet';
import { WebScreen, type WebScreenHandle } from './src/screens/WebScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  lockDelayMs,
  saveSettings,
  type Settings,
} from './src/settings';
import { usePalette } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Expo Go cannot change splash options; the default fade is used there.
if (!isRunningInExpoGo()) {
  try {
    SplashScreen.setOptions({ duration: 350, fade: true });
  } catch (error) {
    logError('splash', error);
  }
}

const VERSION = Constants.expoConfig?.version ?? '1.0.0';

export default function App() {
  return (
    <SafeAreaProvider>
      <Vela />
    </SafeAreaProvider>
  );
}

function Vela() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsChecked, setBiometricsChecked] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  /** A deep link waiting for the web view to exist. */
  const [initialUrl, setInitialUrl] = useState<string | undefined>(undefined);

  const palette = usePalette(settings.theme, settings.accent);
  const textScale = useTextScaleFactor(settings);
  const reducedMotion = useReducedMotion(settings);
  const webRef = useRef<WebScreenHandle>(null);
  const settingsRef = useRef<Settings>(settings);
  const onboardedRef = useRef(false);
  const appState = useRef<AppStateStatus>(
    (AppState.currentState ?? 'active') as AppStateStatus,
  );
  const backgroundedAt = useRef<number | null>(null);
  const initialLockApplied = useRef(false);

  settingsRef.current = settings;
  onboardedRef.current = settings.onboarded;

  const entries = useSyncExternalStore(subscribe, getEntries, getEntries);

  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  const ready = settingsLoaded && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    let mounted = true;
    loadSettings()
      .then((loaded) => {
        if (!mounted) return;
        setSettings(loaded);
        setSettingsLoaded(true);
      })
      .catch((error) => {
        logError('settings', error);
        if (mounted) setSettingsLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch((error) => logError('splash', error));
  }, [ready]);

  useEffect(() => {
    try {
      Appearance.setColorScheme(
        settings.theme === 'system' ? 'auto' : settings.theme,
      );
    } catch (error) {
      // Expo Go on some platforms may not expose this; theming still works.
      logError('appearance', error);
    }
  }, [settings.theme]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [hardware, enrolled] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
        ]);
        if (mounted) setBiometricsAvailable(hardware && enrolled);
      } catch (error) {
        if (mounted) setBiometricsAvailable(false);
        logError('biometrics', error);
      } finally {
        if (mounted) setBiometricsChecked(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      saveSettings(next).catch((error) => logError('settings', error));
      return next;
    });
  }, []);

  // Decide once, after boot, whether the app should open locked.
  useEffect(() => {
    if (!ready || !biometricsChecked || initialLockApplied.current) return;
    initialLockApplied.current = true;
    if (settings.biometrics && !biometricsAvailable) {
      updateSettings({ biometrics: false });
    } else if (settings.biometrics) {
      setLocked(true);
    }
  }, [
    ready,
    biometricsChecked,
    biometricsAvailable,
    settings.biometrics,
    updateSettings,
  ]);

  // Privacy cover while the app is in the background, and re-lock on return.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      const previous = appState.current;
      appState.current = next;
      const protect = settings.biometrics && biometricsAvailable;
      const delay = lockDelayMs(settingsRef.current.lockDelay);

      if (next === 'inactive') {
        if (protect) setHidden(true);
        return;
      }

      if (next === 'background') {
        if (protect) {
          setHidden(true);
          backgroundedAt.current = Date.now();
        }
        setSettingsOpen(false);
        setAboutOpen(false);
        setDiagnosticsOpen(false);
        return;
      }

      if (next === 'active' && previous !== 'active') {
        setHidden(false);
        if (protect) {
          const away = backgroundedAt.current
            ? Date.now() - backgroundedAt.current
            : 0;
          if (delay >= 0 && away > delay) setLocked(true);
        }
        backgroundedAt.current = null;
      }
    });
    return () => subscription.remove();
  }, [settings.biometrics, biometricsAvailable]);

  /* ---------------------------------------------------------------------- */
  /* Deep links                                                             */
  /* ---------------------------------------------------------------------- */

  const openDeepLink = useCallback(
    (raw: string) => {
      const target = telegramLinkToWebUrl(raw, settingsRef.current.client);
      if (!target) return;

      // Already running: steer the live web view.
      if (onboardedRef.current && webRef.current) {
        webRef.current.navigateTo(target);
        return;
      }

      // Still onboarding: hold the link and open it once Vela is up.
      setInitialUrl(target);
    },
    [],
  );

  useEffect(() => {
    let mounted = true;
    Linking.getInitialURL()
      .then((url) => {
        if (mounted && url) openDeepLink(url);
      })
      .catch((error) => logError('deeplink', error));

    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (url) openDeepLink(url);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [openDeepLink]);

  // The web view has captured the link; stop re-applying it on later reloads.
  useEffect(() => {
    if (!settings.onboarded || !initialUrl) return;
    const timer = setTimeout(() => setInitialUrl(undefined), 1200);
    return () => clearTimeout(timer);
  }, [settings.onboarded, initialUrl]);

  const authenticate = useCallback(async () => {
    if (!biometricsAvailable) {
      setLocked(false);
      return true;
    }
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Vela',
        promptDescription: 'Your Telegram session is protected.',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use passcode',
        disableDeviceFallback: false,
      });
      if (result.success) {
        setLocked(false);
        hapticSuccess();
        return true;
      }
      return false;
    } catch (error) {
      logError('biometrics', error);
      return false;
    }
  }, [biometricsAvailable]);

  const toggleBiometrics = useCallback(
    async (next: boolean) => {
      if (!next) {
        updateSettings({ biometrics: false });
        return;
      }
      if (!biometricsAvailable) {
        Alert.alert(
          'Biometrics unavailable',
          'Set up Face ID, Touch ID or a fingerprint in your device settings first, then try again.',
        );
        return;
      }
      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Enable app lock',
          promptDescription: 'Confirm it is you to protect Vela.',
          cancelLabel: 'Cancel',
          fallbackLabel: 'Use passcode',
          disableDeviceFallback: false,
        });
        if (result.success) {
          updateSettings({ biometrics: true });
          hapticSuccess();
        } else {
          hapticWarning();
        }
      } catch (error) {
        logError('biometrics', error);
        hapticWarning();
      }
    },
    [biometricsAvailable, updateSettings],
  );

  const openUrl = useCallback(
    async (url: string) => {
      if (!url) return;
      if (!/^https?:/i.test(url)) {
        Linking.openURL(url).catch((error) => logError('links', error));
        return;
      }
      try {
        await WebBrowser.openBrowserAsync(url, {
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
          toolbarColor: palette.bgElevated,
          controlsColor: palette.accent,
          showTitle: true,
          enableBarCollapsing: true,
        });
      } catch (error) {
        logError('browser', error);
        Linking.openURL(url).catch((cause) => logError('links', cause));
      }
    },
    [palette.accent, palette.bgElevated],
  );

  const openCurrentInBrowser = useCallback(() => {
    const url = webRef.current?.getUrl() || webClientUrl(settings.client);
    Linking.openURL(url).catch((error) => logError('links', error));
  }, [settings.client]);

  const signOut = useCallback(() => {
    clearEntries();
    webRef.current?.signOut();
    hapticSuccess();
  }, []);

  const handleContinue = useCallback(() => {
    hapticSuccess();
    updateSettings({ onboarded: true });
  }, [updateSettings]);

  if (!ready) {
    return <View style={styles.boot} />;
  }

  return (
    <TextScaleProvider factor={textScale}>
      <View style={[styles.root, { backgroundColor: palette.bg }]}>
        <StatusBar style={palette.scheme === 'dark' ? 'light' : 'dark'} />

        {settings.onboarded ? (
          <WebScreen
            ref={webRef}
            palette={palette}
            settings={settings}
            initialUrl={initialUrl}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenUrl={openUrl}
          />
        ) : (
          <WelcomeScreen
            palette={palette}
            reducedMotion={reducedMotion}
            onContinue={handleContinue}
            onAbout={() => setAboutOpen(true)}
            onOpenUrl={openUrl}
          />
        )}

        {settings.onboarded ? (
          <>
            <SettingsSheet
              visible={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              palette={palette}
              settings={settings}
              biometricsAvailable={biometricsAvailable}
              diagnosticsCount={entries.length}
              onChange={updateSettings}
              onToggleBiometrics={toggleBiometrics}
              onReload={() => webRef.current?.reload()}
              onOpenBrowser={openCurrentInBrowser}
              onSignOut={signOut}
              onOpenAbout={() => setAboutOpen(true)}
              onOpenDiagnostics={() => setDiagnosticsOpen(true)}
              version={VERSION}
            />
            <AboutSheet
              visible={aboutOpen}
              onClose={() => setAboutOpen(false)}
              palette={palette}
              onOpenUrl={openUrl}
              version={VERSION}
            />
            <DiagnosticsSheet
              visible={diagnosticsOpen}
              onClose={() => setDiagnosticsOpen(false)}
              palette={palette}
            />
          </>
        ) : (
          <AboutSheet
            visible={aboutOpen}
            onClose={() => setAboutOpen(false)}
            palette={palette}
            onOpenUrl={openUrl}
            version={VERSION}
          />
        )}

        {settings.onboarded ? (
          <LockOverlay
            visible={locked}
            palette={palette}
            onAuthenticate={authenticate}
          />
        ) : null}

        {hidden && !locked ? <PrivacyCover palette={palette} /> : null}
      </View>
    </TextScaleProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  boot: {
    flex: 1,
    backgroundColor: '#070B12',
  },
});

