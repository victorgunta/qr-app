import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

const tones = {
  pine: { button: { backgroundColor: colors.pine }, label: { color: colors.white } },
  quiet: { button: { backgroundColor: colors.mist }, label: { color: colors.pine } },
  celadon: { button: { backgroundColor: colors.celadon }, label: { color: colors.pine } },
};

type Props = {
  label: string;
  onPress: () => void;
  tone?: keyof typeof tones;
  disabled?: boolean;
};

export function PrimaryButton({ label, onPress, tone = 'pine', disabled = false }: Props) {
  const { button, label: text } = tones[disabled ? 'quiet' : tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, button, pressed && { opacity: 0.8 }]}>
      <Text style={[styles.label, text, disabled && { color: colors.muted }]}>{label}</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.semibold, fontSize: 18, textAlign: 'center' },
});
