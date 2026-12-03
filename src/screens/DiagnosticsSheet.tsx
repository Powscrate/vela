import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useState, useSyncExternalStore } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Group, SectionLabel, Sheet, TextButton } from '../components/UI';
import { useScaledStyles } from '../lib/a11y';
import {
  clearEntries,
  formatEntries,
  getEntries,
  subscribe,
} from '../lib/diagnostics';
import { fonts, type Palette } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
};

export function DiagnosticsSheet({ visible, onClose, palette }: Props) {
  const styles = useScaledStyles(baseStyles);
  const [copied, setCopied] = useState(false);

  // The ring buffer is a module singleton, so subscribe to it like a store.
  const entries = useSyncExternalStore(
    subscribe,
    getEntries,
    getEntries,
  );

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(formatEntries());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Could not copy', 'The clipboard is unavailable right now.');
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} palette={palette}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: palette.text }]}>Diagnostics</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Problems Vela ran into during this session. Nothing is uploaded —
            this list lives on your device only.
          </Text>
        </View>
      </View>

      {entries.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons
            name="checkmark-circle-outline"
            size={30}
            color={palette.success}
          />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            All quiet
          </Text>
          <Text style={[styles.emptyCopy, { color: palette.textSecondary }]}>
            Nothing has failed since Vela started.
          </Text>
        </View>
      ) : (
        <>
          <SectionLabel palette={palette}>
            {`${entries.length} recorded`}
          </SectionLabel>
          <ScrollView
            style={styles.list}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            <Group palette={palette}>
              {entries
                .slice()
                .reverse()
                .map((entry, index) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.entry,
                      index === entries.length - 1
                        ? {}
                        : {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: palette.border,
                          },
                    ]}
                  >
                    <View style={styles.entryHead}>
                      <Text
                        style={[
                          styles.entryScope,
                          {
                            color:
                              entry.level === 'error'
                                ? palette.danger
                                : palette.warning,
                          },
                        ]}
                      >
                        {entry.scope}
                      </Text>
                      <Text style={[styles.entryTime, { color: palette.textMuted }]}>
                        {new Date(entry.at).toLocaleTimeString()}
                      </Text>
                    </View>
                    <Text
                      style={[styles.entryMessage, { color: palette.textSecondary }]}
                    >
                      {entry.message}
                    </Text>
                  </View>
                ))}
            </Group>
          </ScrollView>
        </>
      )}

      <View style={styles.actions}>
        <TextButton
          label={copied ? 'Copied' : 'Copy to clipboard'}
          icon={copied ? 'checkmark-outline' : 'copy-outline'}
          palette={palette}
          onPress={copy}
          disabled={entries.length === 0}
        />
        <TextButton
          label="Clear"
          icon="trash-outline"
          palette={palette}
          tone="muted"
          disabled={entries.length === 0}
          onPress={clearEntries}
        />
        <TextButton
          label="Close"
          icon="close-outline"
          palette={palette}
          tone="muted"
          onPress={onClose}
        />
      </View>
    </Sheet>
  );
}

const baseStyles = StyleSheet.create({
  header: {
    paddingTop: 12,
    paddingBottom: 4,
  },
  headerText: {
    gap: 4,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    letterSpacing: -0.8,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  list: {
    maxHeight: 320,
  },
  entry: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 3,
  },
  entryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryScope: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  entryTime: {
    fontFamily: fonts.medium,
    fontSize: 10,
  },
  entryMessage: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 34,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  emptyCopy: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 240,
  },
  actions: {
    marginTop: 18,
    alignItems: 'center',
    gap: 2,
  },
});