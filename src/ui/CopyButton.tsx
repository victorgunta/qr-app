import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { t } from '../strings';
import { colors, fonts } from '../theme';
import { Icon } from './Icon';

/** Copies `text` exactly as given. */
export function CopyButton({ text, label = t('copy') }: { text: string; label?: string }) {
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const done = copied === text;
  const copy = () => Clipboard.setStringAsync(text).then(() => setCopied(text), () => {});

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={done ? t('copied') : label}
      accessibilityLiveRegion="polite"
      onPress={copy}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Icon name={done ? 'tick' : 'copy'} color={colors.pine} size={20} />
      <Text style={styles.label}>{done ? t('copied') : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 104,
    minHeight: 56,
    paddingHorizontal: 18,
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
