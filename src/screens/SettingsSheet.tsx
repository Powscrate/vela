import { Ionicons } from '@expo/vector-icons';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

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
import { useScaledStyles } from '../lib/a11y';
import { WEB_CLIENTS } from '../lib/telegram';
import {
  CHAT_DENSITIES,
  LOCK_DELAYS,
  MOTION_PREFERENCES,
  TEXT_SCALES,
  type Settings,
} from '../settings';
import { ACCENTS, fonts, type Palette } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
  settings: Settings;
  biometricsAvailable: boolean;
  diagnosticsCount: number;
  onChange: (patch: Partial<Settings>) => void;
  onToggleBiometrics: (next: boolean) => void;
  onReload: () => void;
  onOpenBrowser: () => void;
  onSignOut: () => void;
  onOpenAbout: () => void;
  onOpenDiagnostics: () => void;
  version: string;
};

/** Horizontal swatch picker for the shell + Telegram Web accent. */
function AccentPicker({
  palette,
  value,
  onChange,
}: {
  palette: Palette;
  value: string;
  onChange: (hex: string) => void;
}) {
  const styles = useScaledStyles(baseStyles);

  return (
    <View style={styles.swatchRow}>
      {ACCENTS.map((swatch) => {
        const active = swatch.hex.toLowerCase() === value.toLowerCase();
        return (
          <IconButton
            key={swatch.id}
            icon={active ? 'checkmark' : 'ellipse'}
            accessibilityLabel={`${swatch.label} accent`}
            onPress={() => onChange(swatch.hex)}
            palette={palette}
            size={36}
            color={active ? '#FFFFFF' : swatch.hex}
            background={active ? swatch.hex : palette.surfaceAlt}
            active={active}
          />
        );
      })}
    </View>
  );
}

export function SettingsSheet({
  visible,
  onClose,
  palette,
  settings,
  biometricsAvailable,
  diagnosticsCount,
  onChange,
  onToggleBiometrics,
  onReload,
  onOpenBrowser,
  onSignOut,
  onOpenAbout,
  onOpenDiagnostics,
  version,
}: Props) {
  const styles = useScaledStyles(baseStyles);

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

  const lockDelayLabel =
    LOCK_DELAYS.find((option) => option.value === settings.lockDelay)?.label ??
    '1 min';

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

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.segmentBlock}>
          <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
            ACCENT
          </Text>
          <AccentPicker
            palette={palette}
            value={settings.accent}
            onChange={(accent) => onChange({ accent })}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {settings.velaAccent
              ? 'Used by the shell and by Telegram Web’s own accents.'
              : 'Used by the shell only — Telegram keeps its own accent.'}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.textScale}
            onChange={(textScale) => onChange({ textScale })}
            options={TEXT_SCALES.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            Size of Vela&apos;s own text. Telegram&apos;s chat text has its own
            control below.
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.motion}
            onChange={(motion) => onChange({ motion })}
            options={MOTION_PREFERENCES.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            System follows your device&apos;s reduce-motion setting.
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

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={String(settings.chatFontScale)}
            onChange={(next) => onChange({ chatFontScale: Number(next) })}
            options={[
              { value: '90', label: '90%' },
              { value: '100', label: '100%' },
              { value: '110', label: '110%' },
              { value: '125', label: '125%' },
            ]}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            Experimental: resizes chat bubbles in Telegram Web. Leave at 100%
            if anything looks off.
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.chatDensity}
            onChange={(chatDensity) => onChange({ chatDensity })}
            options={CHAT_DENSITIES.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            Compact tightens the line spacing between messages.
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
            START PAGE
          </Text>
          <TextInput
            value={settings.startUrl}
            onChangeText={(startUrl) => onChange({ startUrl })}
            placeholder="https://web.telegram.org/a/"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            accessibilityLabel="Telegram Web start page"
            style={[
              styles.input,
              {
                color: palette.text,
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              },
            ]}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {settings.startUrl
              ? 'Vela opens here instead of the client home — handy for a pinned folder.'
              : 'Empty means the selected client’s home. Paste a Telegram Web URL to pin it.'}
          </Text>
          {settings.startUrl ? (
            <TextButton
              label="Use the client home instead"
              icon="refresh-outline"
              palette={palette}
              tone="muted"
              onPress={() => onChange({ startUrl: '' })}
            />
          ) : null}
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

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
        />
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <Row
          icon="tablet-landscape-outline"
          title="Widen automatically"
          subtitle="Switch to the desktop layout on tablets and large screens."
          palette={palette}
          onPress={() =>
            onChange({ autoDesktopMode: !settings.autoDesktopMode })
          }
          right={
            <Toggle
              value={settings.autoDesktopMode}
              onChange={(autoDesktopMode) => onChange({ autoDesktopMode })}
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
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <Row
          icon="chatbubble-ellipses-outline"
          title="Unread count"
          subtitle="Show a badge in the top bar while chats are waiting."
          palette={palette}
          onPress={() =>
            onChange({ showUnreadCount: !settings.showUnreadCount })
          }
          right={
            <Toggle
              value={settings.showUnreadCount}
              onChange={(showUnreadCount) => onChange({ showUnreadCount })}
              palette={palette}
            />
          }
        />
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <Row
          icon="download-outline"
          title="Save downloads automatically"
          subtitle="Send files straight to your gallery instead of asking."
          palette={palette}
          onPress={() =>
            onChange({ autoSaveDownloads: !settings.autoSaveDownloads })
          }
          right={
            <Toggle
              value={settings.autoSaveDownloads}
              onChange={(autoSaveDownloads) =>
                onChange({ autoSaveDownloads })
              }
              palette={palette}
            />
          }
        />
      </Group>

      <SectionLabel palette={palette}>Privacy</SectionLabel>
      <Group palette={palette}>
        <Row
          icon={
            biometricsAvailable ? 'lock-closed-outline' : 'lock-open-outline'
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
        />
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <View style={styles.segmentBlock}>
          <Segmented
            palette={palette}
            value={settings.lockDelay}
            onChange={(lockDelay) => onChange({ lockDelay })}
            options={LOCK_DELAYS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            disabled={!biometricsAvailable}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            {settings.lockDelay === 'never'
              ? 'Vela never locks itself. The privacy cover still hides chats in the switcher.'
              : `Relock after ${lockDelayLabel} away from the app.`}
          </Text>
        </View>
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
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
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
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
        />
        <Row
          icon="bug-outline"
          title="Diagnostics"
          subtitle={
            diagnosticsCount
              ? `${diagnosticsCount} recorded problem${diagnosticsCount === 1 ? '' : 's'} this session.`
              : 'Nothing has gone wrong this session.'
          }
          palette={palette}
          onPress={() => {
            onClose();
            setTimeout(onOpenDiagnostics, 220);
          }}
        />
        <View
          style={[styles.divider, { backgroundColor: palette.border }]}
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

const baseStyles = StyleSheet.create({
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
  fieldBlock: {
    paddingVertical: 12,
    gap: 8,
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  input: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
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