import { Pressable, StyleSheet, Text } from 'react-native';

import { t } from '../strings';
import { colors, fonts } from '../theme';
import { Icon } from './Icon';
import { useCopy } from './useCopy';

export function CopyButton({ text, label = t('copy') }: { text: string; label?: string }) {
  const { copied, copy } = useCopy(text);
  const shown = copied ? t('copied') : label;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={shown}
      accessibilityLiveRegion="polite"
      onPress={copy}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Icon name={copied ? 'tick' : 'copy'} color={colors.pine} size={20} />
      <Text style={styles.label}>{shown}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 104,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 28,
    backgroundColor: colors.celadon,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  pressed: { opacity: 0.7 },
  label: { fontFamily: fonts.semibold, fontSize: 16, color: colors.pine },
});
