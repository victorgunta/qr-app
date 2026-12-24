import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../strings';
import { colors, fonts } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = {
  onPhotos: () => void;
  onType: () => void;
  /** Missing while the app may not use the camera. */
  onShutter?: () => void;
};

export function CaptureRow({ onPhotos, onType, onShutter }: Props) {
  return (
    <View style={styles.row}>
      <Side icon="photo" label={t('photos')} onPress={onPhotos} />
      {onShutter && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('takePhoto')}
          onPress={onShutter}
          style={({ pressed }) => [styles.shutter, pressed && { opacity: 0.6 }]}>
          <View style={styles.inner} />
        </Pressable>
      )}
      <Side icon="type" label={t('type')} onPress={onType} />
    </View>
  );
}

function Side({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.side, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} color={colors.pine} size={28} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'stretch',
    marginTop: 18,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  side: { minWidth: 84, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 15, color: colors.pine },
  shutter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 5,
    borderColor: colors.pine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.pine },
});
