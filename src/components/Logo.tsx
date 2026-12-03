import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { fonts, type Palette } from '../theme';

type MarkProps = {
  size?: number;
  /** Corner radius. Defaults to a squircle-ish 29% of the size. */
  radius?: number;
};

export function LogoMark({ size = 40, radius }: MarkProps) {
  const corner = radius ?? size * 0.29;

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient
          id="vela-mark"
          x1="2"
          y1="1"
          x2="46"
          y2="47"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#2BB3FF" />
          <Stop offset="0.52" stopColor="#4C6FFF" />
          <Stop offset="1" stopColor="#9B5CFF" />
        </LinearGradient>
        <LinearGradient
          id="vela-mark-shine"
          x1="8"
          y1="0"
          x2="30"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="48" height="48" rx={corner * (48 / size)} fill="url(#vela-mark)" />
      <Rect
        width="48"
        height="48"
        rx={corner * (48 / size)}
        fill="url(#vela-mark-shine)"
      />
      <Path
        d="M14 33.6 L35.6 24 L14 14.4 L14 21.6 L27.3 24 L14 26.4 Z"
        fill="#FFFFFF"
      />
      <Circle cx="38" cy="10" r="1.9" fill="#FFFFFF" opacity="0.55" />
    </Svg>
  );
}

type WordmarkProps = {
  size?: number;
  palette: Palette;
};

export function Wordmark({ size = 20, palette }: WordmarkProps) {
  return (
    <View style={styles.wordmark}>
      <Text
        style={[
          styles.wordmarkText,
          {
            fontSize: size,
            lineHeight: size * 1.18,
            color: palette.text,
          },
        ]}
      >
        vela
      </Text>
      <View
        style={{
          width: size * 0.15,
          height: size * 0.15,
          borderRadius: size,
          backgroundColor: palette.accent,
          marginLeft: size * 0.06,
          marginTop: size * 0.62,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wordmark: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  wordmarkText: {
    fontFamily: fonts.extrabold,
    letterSpacing: -0.9,
  },
});
