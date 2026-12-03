import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScaledStyles } from '../lib/a11y';
import { AuroraBackdrop } from '../components/AuroraBackdrop';
import { LogoMark, Wordmark } from '../components/Logo';
import { GradientButton, type IoniconName } from '../components/UI';
import { hapticTap } from '../lib/haptics';
import { fonts, type Palette } from '../theme';

const FEATURES: { icon: IoniconName; title: string; copy: string }[] = [
  {
    icon: 'flash-outline',
    title: 'No subscription',
    copy: 'Every Telegram feature, none of the paywalls.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Your account, untouched',
    copy: 'Sign in once. Chats and messages stay on Telegram.',
  },
  {
    icon: 'sync-outline',
    title: 'Always up to date',
    copy: 'Powered by the official Telegram Web client.',
  },
];

type Props = {
  palette: Palette;
  reducedMotion: boolean;
  onContinue: () => void;
  onAbout: () => void;
  onOpenUrl: (url: string) => void;
};

export function WelcomeScreen({
  palette,
  reducedMotion,
  onContinue,
  onAbout,
  onOpenUrl,
}: Props) {
  const styles = useScaledStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const headlineSize = Math.min(47, Math.max(33, width * 0.122));

  const [heroOpacity] = useState(() => new Animated.Value(0));
  const [heroRise] = useState(() => new Animated.Value(18));
  const [footerOpacity] = useState(() => new Animated.Value(0));
  const [footerRise] = useState(() => new Animated.Value(22));

  useEffect(() => {
    // With reduced motion the content simply appears.
    if (reducedMotion) {
      heroOpacity.setValue(1);
      heroRise.setValue(0);
      footerOpacity.setValue(1);
      footerRise.setValue(0);
      return;
    }

    Animated.stagger(110, [
      Animated.parallel([
        Animated.timing(heroOpacity, {
          toValue: 1,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.spring(heroRise, {
          toValue: 0,
          damping: 18,
          stiffness: 120,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(footerOpacity, {
          toValue: 1,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.spring(footerRise, {
          toValue: 0,
          damping: 18,
          stiffness: 120,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [
    heroOpacity,
    heroRise,
    footerOpacity,
    footerRise,
    reducedMotion,
  ]);

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <AuroraBackdrop palette={palette} />

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + 14,
            paddingBottom: Math.max(insets.bottom, 16) + 18,
          },
        ]}
      >
        <View style={styles.frame}>
          <View style={styles.header}>
            <View style={styles.brand}>
              <LogoMark size={30} />
              <Wordmark size={19} palette={palette} />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="About Vela"
              onPress={() => {
                hapticTap();
                onAbout();
              }}
              style={({ pressed }) => [
                styles.aboutPill,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <Ionicons
                name="sparkles-outline"
                size={13}
                color={palette.accent}
              />
              <Text style={[styles.aboutLabel, { color: palette.textSecondary }]}>
                About
              </Text>
            </Pressable>
          </View>

          <Animated.View
            style={[
              styles.hero,
              {
                opacity: heroOpacity,
                transform: [{ translateY: heroRise }],
              },
            ]}
          >
            <View
              style={[
                styles.eyebrow,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.border,
                },
              ]}
            >
              <View
                style={[styles.eyebrowDot, { backgroundColor: palette.success }]}
              />
              <Text
                style={[styles.eyebrowText, { color: palette.textSecondary }]}
              >
                NO SUBSCRIPTION · NO ADS
              </Text>
            </View>

            <Text
              style={[
                styles.headline,
                {
                  color: palette.text,
                  fontSize: headlineSize,
                  lineHeight: headlineSize * 1.02,
                  letterSpacing: headlineSize * -0.038,
                },
              ]}
            >
              Chats, at{'\n'}the speed of{'\n'}
              <Text style={{ color: palette.accent }}>thought.</Text>
            </Text>

            <Text
              style={[
                styles.lede,
                { color: palette.textSecondary },
              ]}
            >
              A native-feeling home for Telegram Web. Same account, same
              messages — just cleaner, faster, and free.
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.footer,
              {
                opacity: footerOpacity,
                transform: [{ translateY: footerRise }],
              },
            ]}
          >
            <View style={styles.features}>
              {FEATURES.map((feature) => (
                <View key={feature.title} style={styles.feature}>
                  <View
                    style={[
                      styles.featureIcon,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={feature.icon}
                      size={17}
                      color={palette.accent}
                    />
                  </View>
                  <View style={styles.featureBody}>
                    <Text style={[styles.featureTitle, { color: palette.text }]}>
                      {feature.title}
                    </Text>
                    <Text
                      style={[
                        styles.featureCopy,
                        { color: palette.textSecondary },
                      ]}
                    >
                      {feature.copy}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <GradientButton
              label="Continue with Telegram"
              icon="arrow-forward"
              palette={palette}
              onPress={onContinue}
              style={styles.cta}
            />

            <Text style={[styles.legal, { color: palette.textMuted }]}>
              By continuing you agree to Telegram&apos;s{' '}
              <Text
                style={{ color: palette.textSecondary }}
                onPress={() => onOpenUrl('https://telegram.org/tos')}
              >
                Terms
              </Text>{' '}
              and{' '}
              <Text
                style={{ color: palette.textSecondary }}
                onPress={() => onOpenUrl('https://telegram.org/privacy')}
              >
                Privacy Policy
              </Text>
              .
            </Text>

            <Text style={[styles.disclaimer, { color: palette.textMuted }]}>
              Vela is an unofficial shell for Telegram Web and is not
              affiliated with Telegram Messenger LLP.
            </Text>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const baseStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
  },
  frame: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  aboutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aboutLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 30,
    paddingBottom: 26,
  },
  eyebrow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 18,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 6,
  },
  eyebrowText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 1.15,
  },
  headline: {
    fontFamily: fonts.extrabold,
  },
  lede: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22.5,
    letterSpacing: -0.1,
    marginTop: 16,
    maxWidth: 360,
  },
  footer: {
    gap: 0,
  },
  features: {
    marginBottom: 24,
    gap: 3,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 8,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  featureBody: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  featureCopy: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16.5,
    marginTop: 1,
  },
  cta: {
    marginTop: 2,
  },
  legal: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
  disclaimer: {
    fontFamily: fonts.regular,
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 18,
    opacity: 0.8,
  },
});
