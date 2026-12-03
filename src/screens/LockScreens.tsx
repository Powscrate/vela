import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScaledStyles } from '../lib/a11y';
import { AuroraBackdrop } from '../components/AuroraBackdrop';
import { LogoMark, Wordmark } from '../components/Logo';
import { GradientButton, TextButton } from '../components/UI';
import { fonts, type Palette } from '../theme';

type LockProps = {
  visible: boolean;
  palette: Palette;
  onAuthenticate: () => Promise<boolean>;
};

export function LockOverlay({ visible, palette, onAuthenticate }: LockProps) {
  const styles = useScaledStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const prompted = useRef(false);

  const attempt = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const success = await onAuthenticate().catch(() => false);
    setBusy(false);
    if (!success) {
      setMessage('That didn’t work. Give it another try.');
    }
  }, [busy, onAuthenticate]);

  useEffect(() => {
    if (!visible) {
      prompted.current = false;
      return;
    }
    if (prompted.current) return;
    prompted.current = true;
    const timer = setTimeout(() => {
      void attempt();
    }, 420);
    return () => clearTimeout(timer);
  }, [visible, attempt]);

  if (!visible) return null;

  return (
    <View style={[styles.lockRoot, { backgroundColor: palette.bg }]}>
      <AuroraBackdrop palette={palette} subtle />
      <View
        style={[
          styles.lockContent,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={styles.lockCenter}>
          <View style={styles.lockLogo}>
            <LogoMark size={74} radius={22} />
            <View
              style={[
                styles.lockBadge,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Ionicons
                name="lock-closed"
                size={13}
                color={palette.textSecondary}
              />
            </View>
          </View>

          <Text style={[styles.lockTitle, { color: palette.text }]}>
            Vela is locked
          </Text>
          <Text style={[styles.lockCopy, { color: palette.textSecondary }]}>
            Unlock to get back to your chats. Nothing has been opened.
          </Text>

          <GradientButton
            label={busy ? 'Unlocking…' : 'Unlock'}
            icon="finger-print"
            palette={palette}
            disabled={busy}
            onPress={() => void attempt()}
            style={styles.unlockButton}
          />

          {message ? (
            <Text style={[styles.lockError, { color: palette.textMuted }]}>
              {message}
            </Text>
          ) : (
            <TextButton
              label="Use device passcode"
              palette={palette}
              tone="muted"
              onPress={() => void attempt()}
            />
          )}
        </View>

        <View style={styles.lockFooter}>
          <Wordmark size={15} palette={palette} />
        </View>
      </View>
    </View>
  );
}

export function PrivacyCover({ palette }: { palette: Palette }) {
  const styles = useScaledStyles(baseStyles);
  return (
    <View style={[styles.privacyRoot, { backgroundColor: palette.bg }]}>
      <LogoMark size={54} radius={16} />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  lockRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
  },
  lockContent: {
    flex: 1,
    paddingHorizontal: 28,
  },
  lockCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 380,
    width: '100%',
    alignSelf: 'center',
  },
  lockLogo: {
    marginBottom: 26,
  },
  lockBadge: {
    position: 'absolute',
    right: -7,
    bottom: -7,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  lockTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 27,
    letterSpacing: -0.9,
    textAlign: 'center',
  },
  lockCopy: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 280,
  },
  unlockButton: {
    alignSelf: 'stretch',
    marginTop: 26,
  },
  lockError: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 14,
  },
  lockFooter: {
    alignItems: 'center',
    paddingBottom: 4,
    opacity: 0.6,
  },
  privacyRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
});
