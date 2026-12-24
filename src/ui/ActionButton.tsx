import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  filled?: boolean;
  onPine?: boolean;
};

export function ActionButton({ icon, label, onPress, filled, onPine }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}>
      <View style={[styles.circle, onPine && { backgroundColor: colors.celadon }]}>
        <Icon name={icon} color={colors.pine} size={23} filled={filled} />
      </View>
      <Text style={[styles.label, onPine && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, alignItems: 'center', gap: 8 },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.medium, fontSize: 15, color: colors.pine, textAlign: 'center' },
});
