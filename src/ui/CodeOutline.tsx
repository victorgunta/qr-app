import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { grow, type Point } from '../scan/found';
import { colors } from '../theme';

/** Draws round the code the app is showing. Corner points are in the camera view's own units. */
export function CodeOutline({ corners }: { corners: Point[] }) {
  if (corners.length < 3) return null;
  const points = grow(corners, 18)
    .map(({ x, y }) => `${x},${y}`)
    .join(' ');
  return (
    <View testID="outline" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Polygon
          points={points}
          fill="none"
          stroke={colors.pine}
          strokeOpacity={0.55}
          strokeWidth={14}
          strokeLinejoin="round"
        />
        <Polygon
          points={points}
          fill="none"
          stroke={colors.celadon}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
