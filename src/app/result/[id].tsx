import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { parseCode } from '../../codes/parse';
import { typeName } from '../../codes/types';
import { openCode } from '../../drafts';
import { history } from '../../history/db';
import type { Scan } from '../../history/store';
import { check, kinds } from '../../make/encode';
import { t } from '../../strings';
import { colors, fonts } from '../../theme';
import { ActionButton } from '../../ui/ActionButton';
import { CopyButton } from '../../ui/CopyButton';
import { PrimaryButton } from '../../ui/PrimaryButton';
import { SheetScreen } from '../../ui/SheetScreen';
import { useCopy } from '../../ui/useCopy';
import { useLeave } from '../../ui/useLeave';

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [scan] = useState(() => (/^\d+$/.test(id) ? history.get(Number(id)) : null));

  return scan ? <Result scan={scan} /> : <Redirect href="/" />;
}

function Result({ scan }: { scan: Scan }) {
  const code = parseCode(scan.text);
  const leave = useLeave();
  const { copied, copy } = useCopy(code.raw);
  const [kept, setKept] = useState(scan.kept);
  const [cantOpen, setCantOpen] = useState(false);

  // Offered only when the new code would hold exactly what was scanned.
  const kind = kinds.find((option) => option === scan.type);
  const same = kind && check(kind, scan.text);
  const canShow = same && !same.problem && same.text === scan.text;

  const toggleKept = () => {
    history.setKept(scan.id, !kept);
    setKept(!kept);
  };
  const open = (url: string) => {
    setCantOpen(false);
    Linking.openURL(url).catch(() => setCantOpen(true));
  };

  return (
    <SheetScreen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text selectable style={[styles.label, code.label.length > 60 && styles.longLabel]}>
          {code.label}
        </Text>
        {code.kind === 'link' && (
          <>
            <Text selectable style={styles.note}>
              {code.address}
            </Text>
            <Text style={styles.note}>{t('checkAddress')}</Text>
          </>
        )}
        {code.kind === 'wifi' && <Text style={styles.note}>{t('network')}</Text>}
        {code.kind === 'wifi' && !code.password && (
          <Text style={styles.note}>{t('noPassword')}</Text>
        )}
        <Text style={styles.type}>{typeName(scan.type)}</Text>
      </ScrollView>

      {cantOpen && (
        <Text accessibilityRole="alert" style={styles.alert}>
          {t('cantOpen')}
        </Text>
      )}
      <View style={styles.actions}>
        <ActionButton
          icon={copied ? 'tick' : 'copy'}
          label={t(copied ? 'copied' : 'copy')}
          onPress={copy}
        />
        <ActionButton
          icon="share"
          label={t('share')}
          onPress={() => Share.share({ message: code.raw }).catch(() => {})}
        />
        <ActionButton
          icon="keep"
          label={t(kept ? 'kept' : 'keep')}
          filled={kept}
          onPress={toggleKept}
        />
        {canShow && (
          <ActionButton
            icon="qr"
            label={t('showCode')}
            onPress={() => leave(() => openCode({ text: scan.text, kind }))}
          />
        )}
      </View>
      {code.kind === 'link' && (
        <PrimaryButton label={t('openLink')} onPress={() => open(code.url)} />
      )}
      {code.kind === 'phone' && <PrimaryButton label={t('call')} onPress={() => open(code.url)} />}
      {code.kind === 'email' && <PrimaryButton label={t('write')} onPress={() => open(code.url)} />}
      {code.kind === 'wifi' && code.password && (
        <CopyButton text={code.password} label={t('copyPassword')} />
      )}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 36, paddingBottom: 24, gap: 10 },
  label: { fontFamily: fonts.decoded, fontSize: 34, lineHeight: 42, color: colors.pine },
  longLabel: { fontSize: 22, lineHeight: 32 },
  note: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, color: colors.muted },
  type: { marginTop: 6, fontFamily: fonts.medium, fontSize: 15, color: colors.muted },
  alert: {
    paddingTop: 12,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.pine,
    textAlign: 'center',
  },
  actions: { flexDirection: 'row', paddingVertical: 24 },
});
