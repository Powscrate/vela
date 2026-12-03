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
import * as LocalAuthentication from 'expo-local-authentication';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Appearance,
  Linking,
  StyleSheet,
  View,
  type AppStateStatus,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { hapticSuccess, hapticWarning } from './src/lib/haptics';
import { webClientUrl } from './src/lib/telegram';
import { AboutSheet } from './src/screens/AboutSheet';
import { LockOverlay, PrivacyCover } from './src/screens/LockScreens';
import { SettingsSheet } from './src/screens/SettingsSheet';
import { WebScreen, type WebScreenHandle } from './src/screens/WebScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from './src/settings';
import { usePalette } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Expo Go cannot change splash options; the default fade is used there.
if (!isRunningInExpoGo()) {
  SplashScreen.setOptions({ duration: 350, fade: true });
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

  const palette = usePalette(settings.theme);
  const webRef = useRef<WebScreenHandle>(null);
  const appState = useRef<AppStateStatus>(
    (AppState.currentState ?? 'active') as AppStateStatus,
  );
  const backgroundedAt = useRef<number | null>(null);
  const initialLockApplied = useRef(false);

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
    loadSettings().then((loaded) => {
      if (!mounted) return;
      setSettings(loaded);
      setSettingsLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    try {
      Appearance.setColorScheme(
        settings.theme === 'system' ? 'auto' : settings.theme,
      );
    } catch {
      // Expo Go on some platforms may not expose this; theming still works.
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
      } catch {
        if (mounted) setBiometricsAvailable(false);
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
      void saveSettings(next);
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
        return;
      }

      if (next === 'active' && previous !== 'active') {
        setHidden(false);
        if (protect) {
          const away = backgroundedAt.current
            ? Date.now() - backgroundedAt.current
            : 0;
          if (away > 20_000) setLocked(true);
        }
        backgroundedAt.current = null;
      }
    });
    return () => subscription.remove();
  }, [settings.biometrics, biometricsAvailable]);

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
    } catch {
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
      } catch {
        hapticWarning();
      }
    },
    [biometricsAvailable, updateSettings],
  );

  const openUrl = useCallback(
    async (url: string) => {
      if (!url) return;
      if (!/^https?:/i.test(url)) {
        Linking.openURL(url).catch(() => {});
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
      } catch {
        Linking.openURL(url).catch(() => {});
      }
    },
    [palette.accent, palette.bgElevated],
  );

  const openCurrentInBrowser = useCallback(() => {
    const url = webRef.current?.getUrl() || webClientUrl(settings.client);
    Linking.openURL(url).catch(() => {});
  }, [settings.client]);

  const signOut = useCallback(() => {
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
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar style={palette.scheme === 'dark' ? 'light' : 'dark'} />

      {settings.onboarded ? (
        <WebScreen
          ref={webRef}
          palette={palette}
          settings={settings}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenUrl={openUrl}
        />
      ) : (
        <WelcomeScreen
          palette={palette}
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
            onChange={updateSettings}
            onToggleBiometrics={toggleBiometrics}
            onReload={() => webRef.current?.reload()}
            onOpenBrowser={openCurrentInBrowser}
            onSignOut={signOut}
            onOpenAbout={() => setAboutOpen(true)}
            version={VERSION}
          />
          <AboutSheet
            visible={aboutOpen}
            onClose={() => setAboutOpen(false)}
            palette={palette}
            onOpenUrl={openUrl}
            version={VERSION}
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
