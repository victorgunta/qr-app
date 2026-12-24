import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../strings';
import { colors, radius } from '../theme';
import { RoundButton } from './RoundButton';
import { useLeave } from './useLeave';

/** A white sheet on pine with a close button, used by the result and history screens. */
export function SheetScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const leave = useLeave();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.top}>
        <RoundButton icon="close" label={t('close')} onPress={() => leave(router.back)} />
      </View>
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.pine },
  top: { paddingHorizontal: 20, flexDirection: 'row' },
  sheet: {
    flex: 1,
    marginTop: 20,
    paddingHorizontal: 28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.white,
  },
});
