import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import type { Photo } from '../drafts';
import { hasLine, touchAreas, type Area, type Line } from '../read/lines';
import { colors, fonts } from '../theme';

type Props = {
  photo: Photo;
  lines: Line[];
  text: string;
  /** Room above the photo, so its first lines can be scrolled out from under the close button. */
  top: number;
  onToggle: (line: string) => void;
};

/** The photo, with every line of text tappable. Picked lines lift off it. */
export function PhotoLines({ photo, lines, text, top, onToggle }: Props) {
  const { width } = useWindowDimensions();
  const scale = width / photo.width;
  const scroll = useRef<ScrollViewInstance>(null);

  const areas = touchAreas(lines, scale, width);
  const firstLine = lines.length ? Math.min(...lines.map(({ frame }) => frame.y)) : 0;
  useEffect(() => {
    scroll.current?.scrollTo({ y: Math.max(0, firstLine * scale - 120), animated: false });
  }, [firstLine, scale]);

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[styles.content, lines.length > 0 && { paddingTop: top }]}>
      <View style={{ width, height: photo.height * scale }}>
        <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} />
        {lines.map((line, i) => (
          <LineButton
            key={i}
            line={line}
            area={areas[i]}
            size={line.frame.height * scale}
            picked={hasLine(text, line.text)}
            onPress={() => onToggle(line.text)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

type LineProps = {
  line: Line;
  area: Area;
  /** The line's height on screen. */
  size: number;
  picked: boolean;
  onPress: () => void;
};

function LineButton({ line: { text }, area, size, picked, onPress }: LineProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={[styles.line, area, picked && { zIndex: 1 }]}>
      {/* Drawn at the line's own size, and never in the way of a tap on its neighbour. */}
      <View pointerEvents="none" style={{ height: picked ? Math.max(22, size + 10) : size + 4 }}>
        {picked ? (
          <Strip text={text} size={Math.min(30, Math.max(13, size * 0.72))} />
        ) : (
          <View style={styles.found} />
        )}
      </View>
    </Pressable>
  );
}

function Strip({ text, size }: { text: string; size: number }) {
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (gone) return;
      if (still) lift.setValue(1);
      else Animated.spring(lift, { toValue: 1, speed: 18, useNativeDriver: true }).start();
    });
    return () => {
      gone = true;
      lift.stopAnimation();
    };
  }, [lift]);

  const transform = [
    { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
    { rotate: lift.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-1.2deg'] }) },
  ];
  return (
    <Animated.View style={[styles.strip, { transform }]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.stripText, { fontSize: size }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
  line: { position: 'absolute', justifyContent: 'center' },
  found: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.celadon,
    backgroundColor: 'rgba(15, 43, 37, 0.16)',
  },
  strip: {
    flex: 1,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: colors.white,
    elevation: 10,
    justifyContent: 'center',
  },
  stripText: { fontFamily: fonts.decoded, color: colors.pine },
});
