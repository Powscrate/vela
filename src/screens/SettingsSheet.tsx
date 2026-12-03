import { Ionicons } from '@expo/vector-icons';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { LogoMark } from '../components/Logo';
import {
  Group,
  IconButton,
  Row,
  SectionLabel,
  Segmented,
  Sheet,
  TextButton,
  Toggle,
} from '../components/UI';
import { WEB_CLIENTS } from '../lib/telegram';
import type { Settings } from '../settings';
import { fonts, type Palette } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
  settings: Settings;
  biometricsAvailable: boolean;
  onChange: (patch: Partial<Settings>) => void;
  onToggleBiometrics: (next: boolean) => void;
  onReload: () => void;
  onOpenBrowser: () => void;
  onSignOut: () => void;
  onOpenAbout: () => void;
  version: string;
};

export function SettingsSheet({
  visible,
  onClose,
  palette,
  settings,
  biometricsAvailable,
  onChange,
  onToggleBiometrics,
  onReload,
  onOpenBrowser,
  onSignOut,
  onOpenAbout,
  version,
}: Props) {
  const confirmSignOut = () => {
    Alert.alert(
      'Sign out of this device?',
      'This clears the Telegram Web session stored inside Vela. Your account and messages stay safe on Telegram.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: () => {
            onClose();
            setTimeout(onSignOut, 240);
          },
        },
      ],
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} palette={palette}>
      <View style={styles.header}>
        <LogoMark size={46} radius={14} />
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: palette.text }]}>Vela</Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: palette.textMuted }]}>
                v{version}
              </Text>
            </View>
          </View>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Telegram Web, wrapped with care.
          </Text>
        </View>
        <IconButton
          icon="close"
          accessibilityLabel="Close menu"
          onPress={onClose}
          palette={palette}
          size={34}
        />
      </View>

      <SectionLabel palette={palette}>Appearance</SectionLabel>
      <Group palette={palette}>
        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.theme}
            onChange={(theme) => onChange({ theme })}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {settings.theme === 'system'
              ? 'Matching your device setting.'
              : settings.theme === 'dark'
                ? 'Always in the dark.'
                : 'Always bright.'}{' '}
            Vela&apos;s shell only — Telegram keeps its own chat theme.
          </Text>
        </View>
      </Group>

      <SectionLabel palette={palette}>Telegram Web</SectionLabel>
      <Group palette={palette}>
        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.client}
            onChange={(client) => onChange({ client })}
            options={[
              { value: 'a', label: 'Web A' },
              { value: 'k', label: 'Web K' },
            ]}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {WEB_CLIENTS[settings.client].hint}. Switching reloads the client.
          </Text>
        </View>
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <Row
          icon="desktop-outline"
          title="Desktop layout"
          subtitle="A wider layout for tablets and large screens."
          palette={palette}
          onPress={() => onChange({ desktopMode: !settings.desktopMode })}
          right={
            <Toggle
              value={settings.desktopMode}
              onChange={(desktopMode) => onChange({ desktopMode })}
              palette={palette}
            />
          }
          last
        />
      </Group>

      <SectionLabel palette={palette}>Behaviour</SectionLabel>
      <Group palette={palette}>
        <Row
          icon="open-outline"
          title="Open links externally"
          subtitle="Websites open in a clean in-app browser."
          palette={palette}
          onPress={() =>
            onChange({
              openLinksExternally: !settings.openLinksExternally,
            })
          }
          right={
            <Toggle
              value={settings.openLinksExternally}
              onChange={(openLinksExternally) =>
                onChange({ openLinksExternally })
              }
              palette={palette}
            />
          }
        />
        <Row
          icon={
            biometricsAvailable
              ? 'lock-closed-outline'
              : 'lock-open-outline'
          }
          title="App lock"
          subtitle={
            biometricsAvailable
              ? 'Require Face ID or fingerprint when you come back.'
              : 'Set up biometrics in your device settings first.'
          }
          palette={palette}
          disabled={!biometricsAvailable}
          onPress={() =>
            onToggleBiometrics(!(settings.biometrics && biometricsAvailable))
          }
          right={
            <Toggle
              value={settings.biometrics && biometricsAvailable}
              onChange={onToggleBiometrics}
              palette={palette}
              disabled={!biometricsAvailable}
            />
          }
          last
        />
      </Group>

      <SectionLabel palette={palette}>Session</SectionLabel>
      <Group palette={palette}>
        <Row
          icon="refresh-outline"
          title="Reload Telegram"
          subtitle="Useful if the web client stops responding."
          palette={palette}
          onPress={() => {
            onClose();
            setTimeout(onReload, 220);
          }}
        />
        <Row
          icon="open-outline"
          title="Open in browser"
          subtitle="Continue the current page outside Vela."
          palette={palette}
          onPress={() => {
            onClose();
            setTimeout(onOpenBrowser, 220);
          }}
        />
        <Row
          icon="log-out-outline"
          title="Sign out on this device"
          subtitle="Clears the local Telegram Web session."
          palette={palette}
          destructive
          onPress={confirmSignOut}
          last
        />
      </Group>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: palette.textMuted }]}>
          Vela {version} · unofficial Telegram Web client
        </Text>
        <TextButton
          label="About Vela"
          icon="information-circle-outline"
          palette={palette}
          onPress={() => {
            onClose();
            setTimeout(onOpenAbout, 220);
          }}
          tone="muted"
        />
        <View style={styles.footerNote}>
          <Ionicons name="heart-outline" size={11} color={palette.textMuted} />
          <Text style={[styles.footerNoteText, { color: palette.textMuted }]}>
            Made for the chats that matter.
          </Text>
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    paddingBottom: 2,
  },
  headerText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    letterSpacing: -0.8,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 1,
  },
  segmentBlock: {
    paddingVertical: 12,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 8,
    marginLeft: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
    gap: 1,
  },
  footerText: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    textAlign: 'center',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  footerNoteText: {
    fontFamily: fonts.regular,
    fontSize: 10,
  },
});
