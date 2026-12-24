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
import { hasLine, type Line } from '../read/lines';
import { colors, fonts } from '../theme';

type Props = { photo: Photo; lines: Line[]; text: string; onToggle: (line: string) => void };

/** The photo, with every line of text tappable. Picked lines lift off it. */
export function PhotoLines({ photo, lines, text, onToggle }: Props) {
  const { width } = useWindowDimensions();
  const scale = width / photo.width;
  const scroll = useRef<ScrollViewInstance>(null);

  const firstLine = lines.length ? Math.min(...lines.map(({ frame }) => frame.y)) : 0;
  useEffect(() => {
    scroll.current?.scrollTo({ y: Math.max(0, firstLine * scale - 120), animated: false });
  }, [firstLine, scale]);

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.content}>
      <View style={{ width, height: photo.height * scale }}>
        <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} />
        {lines.map((line, i) => (
          <LineButton
            key={i}
            line={line}
            scale={scale}
            room={width}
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
  scale: number;
  room: number;
  picked: boolean;
  onPress: () => void;
};

function LineButton({ line: { text, frame }, scale, room, picked, onPress }: LineProps) {
  // At least a finger tall, centred on the line in the photo.
  const height = Math.max(36, frame.height * scale + 8);
  const left = Math.max(4, frame.x * scale - 8);
  const place = {
    left,
    top: (frame.y + frame.height / 2) * scale - height / 2,
    height,
    width: Math.min(frame.width * scale + 24, room - left - 4),
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={[styles.line, place, picked && { zIndex: 1 }]}>
      {picked ? (
        <Strip text={text} size={Math.min(30, Math.max(14, frame.height * scale * 0.72))} />
      ) : (
        <View style={styles.found} />
      )}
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
  line: { position: 'absolute' },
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
