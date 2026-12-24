import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { parseCode } from '../codes/parse';
import { typeName } from '../codes/types';
import { history } from '../history/db';
import type { Scan } from '../history/store';
import { phoneLanguage, t } from '../strings';
import { colors, fonts } from '../theme';
import { Icon } from '../ui/Icon';
import { PrimaryButton } from '../ui/PrimaryButton';
import { SheetScreen } from '../ui/SheetScreen';

export default function HistoryScreen() {
  const [scans, setScans] = useState<Scan[]>([]);
  const refresh = useCallback(() => setScans(history.list()), []);
  useFocusEffect(refresh);

  const askToClear = () =>
    Alert.alert(t('clearHistory'), t('clearConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('clear'),
        style: 'destructive',
        onPress: () => {
          history.clear();
          refresh();
        },
      },
    ]);

  return (
    <SheetScreen>
      <FlatList
        data={scans}
        keyExtractor={({ id }) => String(id)}
        renderItem={({ item }) => <Row scan={item} />}
        ListHeaderComponent={
          <Text accessibilityRole="header" style={styles.title}>
            {t('history')}
          </Text>
        }
        ListEmptyComponent={<Text style={styles.empty}>{t('historyEmpty')}</Text>}
        contentContainerStyle={styles.list}
      />
      {scans.some(({ kept }) => !kept) && (
        <PrimaryButton tone="quiet" label={t('clearHistory')} onPress={askToClear} />
      )}
    </SheetScreen>
  );
}

function Row({ scan }: { scan: Scan }) {
  const label = parseCode(scan.text).label.replace(/\s+/g, ' ');
  const date = new Date(scan.scannedAt).toLocaleString(phoneLanguage() === 'ro' ? 'ro' : 'en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        label,
        typeName(scan.type),
        date,
        ...(scan.kept ? [t('kept')] : []),
      ].join(', ')}
      onPress={() => router.push(`/result/${scan.id}`)}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={styles.rowText}>
        <Text testID="label" numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        <Text style={styles.date}>
          {typeName(scan.type)}, {date}
        </Text>
      </View>
      {scan.kept && <Icon name="keep" color={colors.pine} filled />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 36, paddingBottom: 24 },
  title: {
    marginBottom: 14,
    fontFamily: fonts.decoded,
    fontSize: 34,
    lineHeight: 42,
    color: colors.pine,
  },
  empty: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, color: colors.muted },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.mist,
  },
  rowText: { flex: 1, gap: 3 },
  label: { fontFamily: fonts.decoded, fontSize: 20, color: colors.pine },
  date: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
