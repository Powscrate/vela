import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import type { Palette } from '../theme';

type Props = {
  palette: Palette;
  /** Softer blobs for sheets and error states. */
  subtle?: boolean;
};

/**
 * Soft, code-drawn aurora used behind the onboarding and empty states.
 * Radial gradients give us a blur look without any bitmap assets.
 */
export function AuroraBackdrop({ palette, subtle = false }: Props) {
  const dark = palette.scheme === 'dark';
  const boost = subtle ? 0.55 : 1;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="aurora-blue" cx="16%" cy="4%" r="72%">
            <Stop
              offset="0"
              stopColor="#2BB3FF"
              stopOpacity={(dark ? 0.5 : 0.3) * boost}
            />
            <Stop
              offset="0.55"
              stopColor="#2BB3FF"
              stopOpacity={(dark ? 0.14 : 0.08) * boost}
            />
            <Stop offset="1" stopColor="#2BB3FF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="aurora-violet" cx="96%" cy="30%" r="62%">
            <Stop
              offset="0"
              stopColor="#9B5CFF"
              stopOpacity={(dark ? 0.42 : 0.2) * boost}
            />
            <Stop offset="1" stopColor="#9B5CFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="aurora-mint" cx="6%" cy="94%" r="58%">
            <Stop
              offset="0"
              stopColor="#20D6C7"
              stopOpacity={(dark ? 0.18 : 0.12) * boost}
            />
            <Stop offset="1" stopColor="#20D6C7" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="aurora-fade" x1="0" y1="0.55" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.bg} stopOpacity="0" />
            <Stop offset="1" stopColor={palette.bg} stopOpacity="0.92" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#aurora-blue)" />
        <Rect width="100%" height="100%" fill="url(#aurora-violet)" />
        <Rect width="100%" height="100%" fill="url(#aurora-mint)" />
        <Rect width="100%" height="100%" fill="url(#aurora-fade)" />
      </Svg>
    </View>
  );
}
