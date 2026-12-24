import { Pressable, StyleSheet, Text, View } from 'react-native';

import { typeName } from '../codes/types';
import { kinds, type Kind } from '../make/encode';
import { colors, fonts } from '../theme';

export function KindPicker({ kind, onChange }: { kind: Kind; onChange: (kind: Kind) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {kinds.map((option) => {
        const checked = option === kind;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={typeName(option)}
            accessibilityState={{ checked }}
            onPress={() => onChange(option)}
            style={[styles.option, checked && styles.checked]}>
            <Text style={[styles.label, checked && { color: colors.white }]}>
              {typeName(option)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexGrow: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    backgroundColor: colors.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.pine },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.pine },
});
