import { Pressable, StyleSheet } from 'react-native';

import { colors } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; label: string; onPress: () => void; active?: boolean };

export function RoundButton({ icon, label, onPress, active = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        active && { backgroundColor: colors.celadon },
        pressed && { opacity: 0.7 },
      ]}>
      <Icon name={icon} color={colors.pine} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
});
