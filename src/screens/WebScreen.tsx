import { Ionicons } from '@expo/vector-icons';
import { useNetInfo } from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewProps } from 'react-native-webview';
import type {
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import { AuroraBackdrop } from '../components/AuroraBackdrop';
import { LogoMark, Wordmark } from '../components/Logo';
import { GradientButton, IconButton, TextButton } from '../components/UI';
import { useReducedMotion, useScaledStyles } from '../lib/a11y';
import { logError } from '../lib/diagnostics';
import { saveTelegramFile } from '../lib/downloads';
import {
  bridgeScript,
  classifyUrl,
  clearSessionScript,
  desktopUserAgent,
  setOpenLinksScript,
  unreadCountScript,
  webClientUrl,
} from '../lib/telegram';
import { webThemeScript } from '../lib/webTheme';
import type { Settings } from '../settings';
import { fonts, type Palette } from '../theme';

export type WebScreenHandle = {
  reload: () => void;
  signOut: () => void;
  getUrl: () => string;
  /** Loads a Telegram Web URL, used for deep links and quick jumps. */
  navigateTo: (url: string) => void;
};

type Props = {
  palette: Palette;
  settings: Settings;
  /** A deep link to open once the web view is up. */
  initialUrl?: string;
  onOpenSettings: () => void;
  onOpenUrl: (url: string) => void;
};

type Phase = 'booting' | 'ready' | 'error';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

/**
 * react-native-webview's class is declared as `Component<WebViewProps & P>`
 * with `P = undefined`, which collapses to `never` under strict TS. Re-type it
 * as a regular component so the props stay checked.
 */
type WebViewInstance = ComponentRef<typeof WebView>;
const NativeWebView = WebView as unknown as ForwardRefExoticComponent<
  WebViewProps & RefAttributes<WebViewInstance>
>;

export const WebScreen = forwardRef<WebScreenHandle, Props>(function WebScreen(
  { palette, settings, initialUrl, onOpenSettings, onOpenUrl },
  ref,
) {
  const insets = useSafeAreaInsets();
  const netInfo = useNetInfo();
  const webRef = useRef<WebViewInstance>(null);
  const styles = useScaledStyles(baseStyles);
  const reducedMotion = useReducedMotion(settings);
  const isWide = useWindowDimensions().width >= 900;
  const desktop = settings.desktopMode || (settings.autoDesktopMode && isWide);

  const [phase, setPhase] = useState<Phase>(() =>
    Platform.OS === 'web' ? 'ready' : 'booting',
  );
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [webKey, setWebKey] = useState(0);
  const [sourceUrl, setSourceUrl] = useState(
    () => initialUrl || webClientUrl(settings.client, settings.startUrl),
  );
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(sourceUrl);
  const [unread, setUnread] = useState<number | null>(null);

  const failedRef = useRef(false);
  const fadingRef = useRef(false);
  const firstSettingsRun = useRef(true);
  const [splash] = useState(() => new Animated.Value(1));
  const [pulse] = useState(() => new Animated.Value(0));

  const boot = useCallback(() => {
    failedRef.current = false;
    fadingRef.current = false;
    setError(null);
    setProgress(0);
    setPhase(Platform.OS === 'web' ? 'ready' : 'booting');
    splash.setValue(1);
    setWebKey((key) => key + 1);
  }, [splash]);

  // Remount the web view when the underlying client or layout changes.
  useEffect(() => {
    if (firstSettingsRun.current) {
      firstSettingsRun.current = false;
      return;
    }
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.client, desktop, settings.startUrl]);

  // Keep outbound-link behaviour in sync without reloading the page.
  useEffect(() => {
    webRef.current?.injectJavaScript(
      setOpenLinksScript(settings.openLinksExternally),
    );
  }, [settings.openLinksExternally]);

  // Start or stop the unread poller when the user toggles it.
  useEffect(() => {
    webRef.current?.injectJavaScript(unreadCountScript(settings.showUnreadCount));
  }, [settings.showUnreadCount]);

  useEffect(() => {
    // Only pulse animation during boot phase to avoid white screen flash
    if (phase !== 'booting' || reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulse, reducedMotion]);

  const finishBoot = useCallback(() => {
    if (phase !== 'booting' || fadingRef.current) return;
    fadingRef.current = true;
    setProgress(1);
    Animated.timing(splash, {
      toValue: 0,
      duration: 320,
      useNativeDriver: true,
    }).start(() => {
      if (!failedRef.current) setPhase('ready');
    });
  }, [splash, phase]);

  const applyWebTheme = useCallback(() => {
    webRef.current?.injectJavaScript(
      webThemeScript({
        client: settings.client,
        scheme: palette.scheme,
        accent: palette.accent,
        syncTheme: settings.syncTheme,
        velaAccent: settings.velaAccent,
        chatFontScale: settings.chatFontScale,
        chatDensity: settings.chatDensity,
      }),
    );
  }, [
    palette.accent,
    palette.scheme,
    settings.chatDensity,
    settings.chatFontScale,
    settings.client,
    settings.syncTheme,
    settings.velaAccent,
  ]);

  // Theme is applied once during boot via handleLoadEnd.
  // Removed live re-injection to prevent white screen flash on palette changes.

  useImperativeHandle(
    ref,
    () => ({
      reload: () => {
        if (error) {
          boot();
        } else {
          webRef.current?.reload();
        }
      },
      signOut: () => {
        webRef.current?.clearCache(true);
        webRef.current?.injectJavaScript(clearSessionScript(settings.client));
      },
      getUrl: () => currentUrl || sourceUrl,
      navigateTo: (url: string) => {
        if (!url) return;
        setSourceUrl(url);
        setCurrentUrl(url);
        boot();
      },
    }),
    [boot, currentUrl, error, settings.client, sourceUrl],
  );

  // Android hardware back: first step back through web history, then confirm.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (canGoBack) {
          webRef.current?.goBack();
          return true;
        }
        Alert.alert(
          'Leave Vela?',
          'Your chats stay safely in Telegram. You can pick up right where you left off next time.',
          [
            { text: 'Stay', style: 'cancel' },
            {
              text: 'Leave',
              style: 'destructive',
              onPress: () => BackHandler.exitApp(),
            },
          ],
        );
        return true;
      },
    );
    return () => subscription.remove();
  }, [canGoBack]);

  const handleLoadStart = useCallback(() => {
    failedRef.current = false;
    if (phase === 'ready') setProgress(0.04);
  }, [phase]);

  const handleProgress = useCallback((value: number) => {
    setProgress(Math.max(0.02, Math.min(1, value)));
  }, []);

  const handleLoadEnd = useCallback(() => {
    if (failedRef.current) return;
    setProgress(1);
    finishBoot();
    // Telegram may finish applying its saved theme after the page loads.
    applyWebTheme();
    webRef.current?.injectJavaScript(
      unreadCountScript(settings.showUnreadCount),
    );
  }, [applyWebTheme, finishBoot, settings.showUnreadCount]);

  const fail = useCallback((message: string) => {
    failedRef.current = true;
    setError(message);
    setPhase('error');
  }, []);

  const handleError = useCallback(
    (event: WebViewErrorEvent) => {
      const { code, description } = event.nativeEvent;
      // -999 / cancelled loads are not real failures.
      if (code === -999 || /cancell?ed/i.test(description ?? '')) return;
      logError('webview', description ?? `load failed (${code})`);
      fail(description || 'The connection to Telegram was interrupted.');
    },
    [fail],
  );

  const handleHttpError = useCallback(
    (event: WebViewHttpErrorEvent) => {
      const { statusCode, url } = event.nativeEvent;
      if (statusCode < 400) return;
      try {
        const path = new URL(url).pathname.replace(/\/+$/, '');
        if (path !== '/a' && path !== '/k') return;
      } catch {
        return;
      }
      fail(`Telegram Web responded with ${statusCode}.`);
    },
    [fail],
  );

  const handleNavigation = useCallback((nav: WebViewNavigation) => {
    setCurrentUrl(nav.url);
    setCanGoBack(nav.canGoBack);
  }, []);

  const handleShouldStart = useCallback(
    (url: string, isTopFrame: boolean): boolean => {
      if (isTopFrame === false) return true;
      const kind = classifyUrl(url);
      if (kind === 'internal') return true;
      if (kind === 'scheme') {
        Linking.openURL(url).catch(() => {});
        return false;
      }
      onOpenUrl(url);
      return !settings.openLinksExternally;
    },
    [onOpenUrl, settings.openLinksExternally],
  );

  const handleMessage = useCallback(
    (raw: string) => {
      try {
        const payload = JSON.parse(raw) as {
          type?: string;
          url?: string;
          external?: boolean;
          count?: number;
        };
        if (payload.type === 'open-url' && payload.url) {
          if (payload.external === false) {
            Linking.openURL(payload.url).catch((error) =>
              logError('links', error),
            );
          } else if (settings.openLinksExternally) {
            onOpenUrl(payload.url);
          }
          return;
        }
        if (payload.type === 'unread') {
          const count = typeof payload.count === 'number' ? payload.count : 0;
          setUnread(count > 0 ? count : null);
        }
      } catch {
        // Ignore non-Vela messages from the page.
      }
    },
    [onOpenUrl, settings.openLinksExternally],
  );

  // Telegram Web hands documents over through the download channel; Vela fetches
  // them and files them in the gallery (or the share sheet as a fallback).
  const handleFileDownload = useCallback(
    (event: { nativeEvent: { downloadUrl: string } }) => {
      const url = event.nativeEvent?.downloadUrl;
      if (!url) return;

      if (!settings.autoSaveDownloads) {
        Alert.alert(
          'Save this file?',
          'Vela will download it and hand it to your gallery or the share sheet.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Save',
              onPress: () => {
                void saveTelegramFile(url).catch((error) =>
                  logError('downloads', error),
                );
              },
            },
          ],
        );
        return;
      }

      void saveTelegramFile(url).catch((error) => logError('downloads', error));
    },
    [settings.autoSaveDownloads],
  );

  const handleOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      const url = event.nativeEvent.targetUrl;
      if (!url) return;
      if (classifyUrl(url) === 'external') {
        if (settings.openLinksExternally) {
          onOpenUrl(url);
        } else {
          webRef.current?.injectJavaScript(
            `try { location.href = ${JSON.stringify(url)}; } catch (e) {} true;`,
          );
        }
        return;
      }
      webRef.current?.injectJavaScript(
        `try { location.href = ${JSON.stringify(url)}; } catch (e) {} true;`,
      );
    },
    [onOpenUrl, settings.openLinksExternally],
  );

  const showProgressBar = phase === 'ready' && progress > 0 && progress < 1;
  const offline = netInfo.isConnected === false;
  const showUnread = settings.showUnreadCount && unread !== null && unread > 0;
  const webSupported = Platform.OS !== 'web';

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: palette.bgElevated,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: palette.border,
        }}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <LogoMark size={22} radius={7} />
            <Wordmark size={17} palette={palette} />
          </View>

          <View style={styles.topActions}>
            {showUnread ? (
              <View
                accessible
                accessibilityLabel={`${unread} unread`}
                style={[
                  styles.unreadPill,
                  { backgroundColor: palette.accentSoft },
                ]}
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={12}
                  color={palette.accent}
                />
                <Text style={[styles.unreadText, { color: palette.accent }]}>
                  {unread! > 999 ? '999+' : unread}
                </Text>
              </View>
            ) : null}
            <View
              accessible
              accessibilityLabel={offline ? 'Offline' : 'Online'}
              style={[
                styles.statusDotWrap,
                {
                  backgroundColor: offline
                    ? 'rgba(245,181,68,0.14)'
                    : 'rgba(62,213,152,0.13)',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: offline
                      ? palette.warning
                      : palette.success,
                  },
                ]}
              />
            </View>
            <IconButton
              icon="ellipsis-horizontal"
              accessibilityLabel="Open Vela menu"
              onPress={onOpenSettings}
              palette={palette}
              size={34}
            />
          </View>
        </View>
      </View>

      {offline ? (
        <View
          style={[
            styles.offlineBar,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={14} color={palette.warning} />
          <Text style={[styles.offlineText, { color: palette.textSecondary }]}>
            No connection. Telegram will reconnect automatically.
          </Text>
        </View>
      ) : null}

      <View style={styles.webWrap}>
        {webSupported ? (
          <NativeWebView
            key={`${settings.client}-${desktop ? 'desktop' : 'mobile'}-${webKey}-${sourceUrl}`}
            ref={webRef}
            source={{ uri: sourceUrl }}
            userAgent={desktop ? desktopUserAgent() : undefined}
            style={{ flex: 1, backgroundColor: palette.bg }}
            containerStyle={{ backgroundColor: palette.bg }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            cacheEnabled
            allowsInlineMediaPlayback
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction={false}
            allowsLinkPreview={false}
            allowsBackForwardNavigationGestures={false}
            setSupportMultipleWindows={false}
            setBuiltInZoomControls={false}
            setDisplayZoomControls={false}
            textZoom={100}
            overScrollMode="never"
            bounces={false}
            contentInsetAdjustmentBehavior="never"
            pullToRefreshEnabled={true}
            mixedContentMode="never"
            mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
            applicationNameForUserAgent={`Vela/${APP_VERSION}`}
            injectedJavaScriptBeforeContentLoaded={bridgeScript(
              settings.openLinksExternally,
            )}
            onLoadStart={handleLoadStart}
            onLoadProgress={(event) =>
              handleProgress(event.nativeEvent.progress)
            }
            onLoadEnd={handleLoadEnd}
            onError={handleError}
            onHttpError={handleHttpError}
            onNavigationStateChange={handleNavigation}
            onMessage={(event) => handleMessage(event.nativeEvent.data)}
            onShouldStartLoadWithRequest={(event) =>
              handleShouldStart(event.url, event.isTopFrame)
            }
            onOpenWindow={handleOpenWindow}
            onFileDownload={handleFileDownload}
            onContentProcessDidTerminate={() => webRef.current?.reload()}
            onRenderProcessGone={() => {
              Alert.alert(
                'Vela restarted the page',
                'The web view ran out of memory. Your chats are safe.',
              );
              boot();
            }}
          />
        ) : (
          <WebPreviewNotice palette={palette} onOpenUrl={onOpenUrl} url={sourceUrl} />
        )}


        {showProgressBar ? (
          <View pointerEvents="none" style={styles.progressTrack}>
            <LinearGradient
              colors={[...palette.gradient]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>
        ) : null}

        {phase === 'error' ? (
          <ErrorOverlay
            palette={palette}
            message={error}
            onRetry={boot}
            onOpenBrowser={() => onOpenUrl(currentUrl)}
          />
        ) : null}
      </View>

      <View style={{ height: insets.bottom, backgroundColor: palette.bg }} />

      {phase === 'booting' && webSupported ? (
        <Animated.View
          style={[
            styles.splash,
            { backgroundColor: palette.bg, opacity: splash },
          ]}
        >
          <AuroraBackdrop palette={palette} subtle />
          <View style={styles.splashBody}>
            <View style={styles.logoWrap}>
              <Animated.View
                style={[
                  styles.logoHalo,
                  {
                    backgroundColor: palette.accent,
                    opacity: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.3, 1],
                    }),                    transform: [
                      {
                        scale: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.12],
                        }),
                      },
                    ],
                  },
                ]}
              />
              <LogoMark size={64} radius={19} />
            </View>

            <View style={styles.splashTitle}>
              <Wordmark size={25} palette={palette} />
            </View>
            <Text style={[styles.splashCaption, { color: palette.textSecondary }]}>
              Connecting to Telegram…
            </Text>

            <View
              style={[
                styles.loadTrack,
                { backgroundColor: palette.surfaceAlt },
              ]}
            >
              <LinearGradient
                colors={[...palette.gradient]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.loadFill,
                  { width: `${Math.max(6, progress * 100)}%` },
                ]}
              />
            </View>
          </View>

          <View
            style={[
              styles.splashFooter,
              { bottom: Math.max(insets.bottom, 18) + 8 },
            ]}
          >
            <Ionicons
              name="lock-closed-outline"
              size={12}
              color={palette.textMuted}
            />
            <Text style={[styles.splashPrivacy, { color: palette.textMuted }]}>
              Your session stays on this device
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
});

/* -------------------------------------------------------------------------- */

/**
 * `react-native-webview` has no web implementation, so the browser preview would
 * otherwise render the library's own "does not support this platform" text.
 * This explains the limitation instead and offers the real client.
 */
function WebPreviewNotice({
  palette,
  url,
  onOpenUrl,
}: {
  palette: Palette;
  url: string;
  onOpenUrl: (url: string) => void;
}) {
  const styles = useScaledStyles(baseStyles);

  return (
    <View style={styles.noticeRoot}>
      <AuroraBackdrop palette={palette} subtle />
      <View style={styles.noticeContent}>
        <View
          style={[
            styles.noticeIcon,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="phone-portrait-outline" size={28} color={palette.accent} />
        </View>
        <Text style={[styles.noticeTitle, { color: palette.text }]}>
          Open Vela on a device
        </Text>
        <Text style={[styles.noticeCopy, { color: palette.textSecondary }]}>
          The Telegram web client runs in a native WebView, which a browser
          cannot provide. Every part of the Vela shell works here — the chats
          themselves need Expo Go or a build.
        </Text>
        <GradientButton
          label="Open Telegram Web"
          palette={palette}
          onPress={() => onOpenUrl(url)}
          icon="open-outline"
          style={styles.noticeButton}
        />
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */

function ErrorOverlay({
  palette,
  message,
  onRetry,
  onOpenBrowser,
}: {
  palette: Palette;
  message: string | null;
  onRetry: () => void;
  onOpenBrowser: () => void;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <View style={[styles.errorRoot, { backgroundColor: palette.bg }]}>
      <AuroraBackdrop palette={palette} subtle />
      <View style={styles.errorContent}>
        <View
          style={[
            styles.errorIcon,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons
            name="cloud-offline-outline"
            size={30}
            color={palette.accent}
          />
        </View>
        <Text style={[styles.errorTitle, { color: palette.text }]}>
          Can&apos;t reach Telegram
        </Text>
        <Text style={[styles.errorCopy, { color: palette.textSecondary }]}>
          {message?.trim() ||
            'Check your connection and try again. Your chats are still safe on Telegram.'}
        </Text>
        <GradientButton
          label="Try again"
          palette={palette}
          onPress={onRetry}
          icon="refresh"
          style={styles.errorButton}
        />
        <TextButton
          label="Open in browser instead"
          palette={palette}
          onPress={onOpenBrowser}
          icon="open-outline"
          tone="muted"
        />
        <Text style={[styles.errorHost, { color: palette.textMuted }]}>
          web.telegram.org
        </Text>
      </View>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    height: 44,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDotWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  unreadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 11,
  },
  unreadText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  offlineText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    flex: 1,
  },
  webWrap: {
    flex: 1,
    overflow: 'hidden',
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  progressFill: {
    height: 2.5,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  splash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashBody: {
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: -20,
  },
  logoWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoHalo: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 30,
  },
  splashTitle: {
    marginTop: 18,
    alignItems: 'center',
  },
  splashCaption: {
    fontFamily: fonts.medium,
    fontSize: 13,
    marginTop: 10,
    letterSpacing: -0.1,
  },
  loadTrack: {
    width: 148,
    height: 4,
    borderRadius: 4,
    marginTop: 22,
    overflow: 'hidden',
  },
  loadFill: {
    height: 4,
    borderRadius: 4,
  },
  splashFooter: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  splashPrivacy: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  errorRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContent: {
    alignItems: 'center',
    paddingHorizontal: 30,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  errorIcon: {
    width: 74,
    height: 74,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 22,
  },
  errorTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 25,
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  errorCopy: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 310,
  },
  errorButton: {
    alignSelf: 'stretch',
    marginTop: 26,
  },
  errorHost: {
    fontFamily: fonts.medium,
    fontSize: 10,
    letterSpacing: 0.4,
    marginTop: 18,
    opacity: 0.7,
  },
  noticeRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeContent: {
    alignItems: 'center',
    paddingHorizontal: 30,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  noticeIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 20,
  },
  noticeTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 23,
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  noticeCopy: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 320,
  },
  noticeButton: {
    alignSelf: 'stretch',
    marginTop: 24,
  },
});
