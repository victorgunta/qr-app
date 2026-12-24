import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Props = { label: string; onPress: () => void; quiet?: boolean };

export function PrimaryButton({ label, onPress, quiet = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, quiet && styles.quiet, pressed && { opacity: 0.8 }]}>
      <Text style={[styles.label, quiet && styles.quietLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    minHeight: 60,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.control,
    backgroundColor: colors.pine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quiet: { backgroundColor: colors.mist },
  label: { fontFamily: fonts.semibold, fontSize: 18, color: colors.white, textAlign: 'center' },
  quietLabel: { color: colors.pine },
});
