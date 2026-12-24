import { useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { parseCode } from '../codes/parse';
import { t } from '../strings';
import { colors, fonts } from '../theme';
import { CopyButton } from './CopyButton';

type Props = { text: string; onOpen: () => void; onClose: () => void };

export function FoundBar({ text, onOpen, onClose }: Props) {
  const label = parseCode(text).label.replace(/\s+/g, ' ');

  const close = useRef(onClose);
  close.current = onClose;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => dy > 12 && dy > Math.abs(dx),
      onPanResponderRelease: (_, { dy }) => {
        if (dy > 32) close.current();
      },
    })
  ).current;

  return (
    <View {...swipe.panHandlers} style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${t('details')}`}
        accessibilityActions={[{ name: 'close', label: t('close') }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'close') onClose();
        }}
        onPress={onOpen}
        style={styles.details}>
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        <Text style={styles.hint}>{t('details')}</Text>
      </Pressable>
      <CopyButton text={text} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 80,
    marginHorizontal: 20,
    paddingLeft: 26,
    paddingRight: 12,
    paddingVertical: 12,
    borderRadius: 40,
    backgroundColor: colors.white,
    elevation: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  details: { flex: 1, minHeight: 56, justifyContent: 'center', gap: 2 },
  label: { fontFamily: fonts.decoded, fontSize: 21, color: colors.pine },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
