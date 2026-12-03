import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useScaledStyles } from '../lib/a11y';
import { LogoMark } from '../components/Logo';
import {
  Group,
  IconButton,
  Row,
  SectionLabel,
  Sheet,
  type IoniconName,
} from '../components/UI';
import { fonts, type Palette } from '../theme';

const HOW_IT_WORKS: { icon: IoniconName; title: string; copy: string }[] = [
  {
    icon: 'shield-checkmark-outline',
    title: 'Official web client',
    copy: 'Chats load straight from web.telegram.org, the same client you use in a browser.',
  },
  {
    icon: 'sparkles-outline',
    title: 'Free, forever',
    copy: 'No Vela subscription, no premium tier, no extra account. Use your existing login.',
  },
  {
    icon: 'phone-portrait-outline',
    title: 'Session stays here',
    copy: 'Your Telegram login is stored in this app on this device. Vela has no servers.',
  },
];

const NOTES = [
  'Background notifications are limited by the web client. Keep Telegram installed if you rely on push alerts.',
  'Calls, downloads and some media features depend on Telegram Web inside the web view.',
  "Vela's theme styles the native shell. Telegram Web keeps its own chat theme, which you can change inside Telegram's settings.",
  'Vela is an independent project, not affiliated with Telegram Messenger LLP.',
];

type Props = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
  onOpenUrl: (url: string) => void;
  version: string;
};

export function AboutSheet({
  visible,
  onClose,
  palette,
  onOpenUrl,
  version,
}: Props) {
  const styles = useScaledStyles(baseStyles);
  return (
    <Sheet visible={visible} onClose={onClose} palette={palette}>
      <View style={styles.header}>
        <LogoMark size={46} radius={14} />
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: palette.text }]}>
              About Vela
            </Text>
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
            Telegram Web, minus the browser.
          </Text>
        </View>
        <IconButton
          icon="close"
          accessibilityLabel="Close about"
          onPress={onClose}
          palette={palette}
          size={34}
        />
      </View>

      <Text style={[styles.lede, { color: palette.textSecondary }]}>
        A small, independent client that puts the official Telegram Web app
        into a native, full-screen shell. No subscription. No middleman. Just
        your chats.
      </Text>

      <SectionLabel palette={palette}>How it works</SectionLabel>
      <Group palette={palette}>
        {HOW_IT_WORKS.map((item, index) => (
          <View
            key={item.title}
            style={[
              styles.infoRow,
              index < HOW_IT_WORKS.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: palette.border,
              },
            ]}
          >
            <View
              style={[
                styles.infoIcon,
                { backgroundColor: palette.accentSoft },
              ]}
            >
              <Ionicons name={item.icon} size={17} color={palette.accent} />
            </View>
            <View style={styles.infoBody}>
              <Text style={[styles.infoTitle, { color: palette.text }]}>
                {item.title}
              </Text>
              <Text style={[styles.infoCopy, { color: palette.textSecondary }]}>
                {item.copy}
              </Text>
            </View>
          </View>
        ))}
      </Group>

      <SectionLabel palette={palette}>Good to know</SectionLabel>
      <View
        style={[
          styles.noteCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.noteHeader}>
          <Ionicons name="information-circle" size={16} color={palette.warning} />
          <Text style={[styles.noteTitle, { color: palette.text }]}>
            Web-app reality check
          </Text>
        </View>
        {NOTES.map((note) => (
          <View key={note} style={styles.noteRow}>
            <View style={[styles.noteDot, { backgroundColor: palette.textMuted }]} />
            <Text style={[styles.noteText, { color: palette.textSecondary }]}>
              {note}
            </Text>
          </View>
        ))}
      </View>

      <SectionLabel palette={palette}>Telegram</SectionLabel>
      <Group palette={palette}>
        <Row
          icon="document-text-outline"
          title="Terms of Service"
          palette={palette}
          onPress={() => onOpenUrl('https://telegram.org/tos')}
        />
        <Row
          icon="lock-closed-outline"
          title="Privacy Policy"
          palette={palette}
          onPress={() => onOpenUrl('https://telegram.org/privacy')}
        />
        <Row
          icon="globe-outline"
          title="telegram.org"
          palette={palette}
          onPress={() => onOpenUrl('https://telegram.org')}
          last
        />
      </Group>

      <Text style={[styles.footer, { color: palette.textMuted }]}>
        Vela {version} · Built as a love letter to good messaging.
      </Text>
    </Sheet>
  );
}

const baseStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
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
  lede: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 13,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  infoBody: {
    flex: 1,
  },
  infoTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  infoCopy: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 2,
  },
  noteCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 9,
  },
  noteTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: -0.1,
  },
  noteRow: {
    flexDirection: 'row',
    gap: 9,
    paddingVertical: 4,
  },
  noteDot: {
    width: 4,
    height: 4,
    borderRadius: 4,
    marginTop: 6,
    opacity: 0.7,
  },
  noteText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 16.5,
  },
  footer: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 4,
  },
});
