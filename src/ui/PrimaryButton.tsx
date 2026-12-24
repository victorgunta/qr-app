import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
      <Text style={styles.label}>{label}</Text>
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
  label: { fontFamily: fonts.semibold, fontSize: 18, color: colors.white, textAlign: 'center' },
});
