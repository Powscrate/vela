import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScaledStyles } from '../lib/a11y';
import { hapticSelect, hapticTap } from '../lib/haptics';
import { fonts, type Palette } from '../theme';

export type IoniconName = keyof typeof Ionicons.glyphMap;

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

type GradientButtonProps = {
  label: string;
  onPress: () => void;
  palette: Palette;
  icon?: IoniconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function GradientButton({
  label,
  onPress,
  palette,
  icon,
  disabled = false,
  style,
}: GradientButtonProps) {
  const styles = useScaledStyles(baseStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          shadowColor: palette.gradient[1],
          opacity: disabled ? 0.55 : pressed ? 0.94 : 1,
          transform: [{ scale: pressed ? 0.988 : 1 }],
        },
        style,
      ]}
    >
      <LinearGradient
        colors={[...palette.gradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, styles.primaryGradient]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.primaryShine}
        pointerEvents="none"
      />
      <Text style={styles.primaryLabel}>{label}</Text>
      {icon ? (
        <Ionicons name={icon} size={19} color="#FFFFFF" style={styles.primaryIcon} />
      ) : null}
    </Pressable>
  );
}

type TextButtonProps = {
  label: string;
  onPress: () => void;
  palette: Palette;
  icon?: IoniconName;
  tone?: 'default' | 'muted' | 'danger';
  disabled?: boolean;
};

export function TextButton({
  label,
  onPress,
  palette,
  icon,
  tone = 'default',
  disabled = false,
}: TextButtonProps) {
  const styles = useScaledStyles(baseStyles);
  const color = disabled
    ? palette.textMuted
    : tone === 'danger'
      ? palette.danger
      : tone === 'muted'
        ? palette.textSecondary
        : palette.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.textButton,
        { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={15} color={color} /> : null}
      <Text style={[styles.textButtonLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  palette,
  accessibilityLabel,
  size = 36,
  color,
  background,
  active = false,
}: {
  icon: IoniconName;
  onPress: () => void;
  palette: Palette;
  accessibilityLabel: string;
  size?: number;
  /** Overrides the glyph colour; defaults to the secondary text colour. */
  color?: string;
  /** Overrides the circular background; defaults to the raised surface. */
  background?: string;
  /** Draws an accent ring, for the selected item in a picker. */
  active?: boolean;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: background ?? palette.surfaceAlt,
          borderWidth: active ? 2 : 0,
          borderColor: palette.bgElevated,
          opacity: pressed ? 0.65 : 1,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={size * 0.48}
        color={color ?? palette.textSecondary}
      />
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Bottom sheet                                                               */
/* -------------------------------------------------------------------------- */

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  palette: Palette;
  children: ReactNode;
};

export function Sheet({ visible, onClose, palette, children }: SheetProps) {
  const styles = useScaledStyles(baseStyles);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [anim] = useState(() => new Animated.Value(visible ? 1 : 0));

  useEffect(() => {
    if (visible) {
      const frame = requestAnimationFrame(() => setMounted(true));
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 24,
        stiffness: 260,
        mass: 0.9,
      }).start();
      return () => cancelAnimationFrame(frame);
    }
    Animated.timing(anim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [visible, anim]);

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.sheetRoot}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: palette.overlay, opacity: anim },
          ]}
        >
          <Pressable
            accessibilityLabel="Close"
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: height * 0.9,
              backgroundColor: palette.bgElevated,
              borderColor: palette.border,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height * 0.65, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.surfaceStrong }]} />
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.sheetContent,
              { paddingBottom: Math.max(insets.bottom, 12) + 18 },
            ]}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Settings building blocks                                                   */
/* -------------------------------------------------------------------------- */

export function SectionLabel({
  children,
  palette,
}: {
  children: string;
  palette: Palette;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
      {children.toUpperCase()}
    </Text>
  );
}

export function Group({
  children,
  palette,
}: {
  children: ReactNode;
  palette: Palette;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <View
      style={[
        styles.group,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      {children}
    </View>
  );
}

type RowProps = {
  icon?: IoniconName;
  title: string;
  subtitle?: string;
  palette: Palette;
  onPress?: () => void;
  right?: ReactNode;
  value?: string;
  destructive?: boolean;
  last?: boolean;
  disabled?: boolean;
};

export function Row({
  icon,
  title,
  subtitle,
  palette,
  onPress,
  right,
  value,
  destructive = false,
  last = false,
  disabled = false,
}: RowProps) {
  const styles = useScaledStyles(baseStyles);
  const content = (
    <>
      {icon ? (
        <View
          style={[
            styles.rowIcon,
            {
              backgroundColor: destructive ? palette.dangerSoft : palette.surfaceAlt,
            },
          ]}
        >
          <Ionicons
            name={icon}
            size={17}
            color={destructive ? palette.danger : palette.accent}
          />
        </View>
      ) : null}
      <View style={styles.rowBody}>
        <Text
          style={[
            styles.rowTitle,
            {
              color: destructive ? palette.danger : palette.text,
              opacity: disabled ? 0.45 : 1,
            },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? null}
      {value ? (
        <Text style={[styles.rowValue, { color: palette.textMuted }]}>{value}</Text>
      ) : null}
      {onPress && !right ? (
        <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
      ) : null}
    </>
  );

  const rowStyle = [
    styles.row,
    !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
  ];

  if (!onPress) {
    return <View style={rowStyle}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={({ pressed }) => [...rowStyle, { opacity: pressed ? 0.6 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

export function Toggle({
  value,
  onChange,
  palette,
  disabled = false,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  palette: Palette;
  disabled?: boolean;
}) {
  return (
    <Switch
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        hapticSelect();
        onChange(next);
      }}
      trackColor={{ false: palette.surfaceStrong, true: palette.accent }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={palette.surfaceStrong}
    />
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  palette,
  disabled = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  palette: Palette;
  disabled?: boolean;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <View
      style={[
        styles.segmented,
        {
          backgroundColor: palette.surfaceAlt,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => {
              if (active) return;
              hapticSelect();
              onChange(option.value);
            }}
            style={[
              styles.segment,
              active && {
                backgroundColor: palette.bgElevated,
                borderColor: palette.border,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segmentLabel,
                {
                  color: active ? palette.text : palette.textSecondary,
                  fontFamily: active ? fonts.bold : fonts.semibold,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SheetHeader({
  palette,
  title,
  subtitle,
  onClose,
  badge,
}: {
  palette: Palette;
  title: string;
  subtitle?: string;
  onClose: () => void;
  badge?: ReactNode;
}) {
  const styles = useScaledStyles(baseStyles);
  return (
    <View style={styles.sheetHeader}>
      <View style={styles.sheetHeaderText}>
        <View style={styles.sheetTitleRow}>
          <Text style={[styles.sheetTitle, { color: palette.text }]}>{title}</Text>
          {badge}
        </View>
        {subtitle ? (
          <Text style={[styles.sheetSubtitle, { color: palette.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <IconButton
        icon="close"
        accessibilityLabel="Close"
        onPress={onClose}
        palette={palette}
        size={34}
      />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  primaryButton: {
    height: 58,
    borderRadius: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.32,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  primaryGradient: {
    borderRadius: 19,
  },
  primaryShine: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    height: 28,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  primaryLabel: {
    color: '#FFFFFF',
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  primaryIcon: {
    marginLeft: 9,
    marginTop: 1,
  },
  textButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  textButtonLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 4,
    marginTop: 10,
    marginBottom: 2,
    opacity: 0.8,
  },
  sheetContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },

  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 6,
  },
  group: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    paddingVertical: 2,
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
  rowSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  rowValue: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
  },

  segmented: {
    flexDirection: 'row',
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
    marginBottom: 2,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  segmentLabel: {
    fontSize: 12.5,
    letterSpacing: -0.1,
  },

  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 4,
    gap: 12,
  },
  sheetHeaderText: {
    flex: 1,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sheetTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 25,
    letterSpacing: -0.8,
  },
  sheetSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 3,
  },
});
