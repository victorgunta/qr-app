import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDraft, openText, type Draft } from '../drafts';
import { history } from '../history/db';
import { encode } from '../make/encode';
import { saveToGallery, shareImage, writeImage } from '../make/files';
import { codeImage } from '../make/image';
import { t, type StringKey } from '../strings';
import { colors, fonts } from '../theme';
import { ActionButton } from '../ui/ActionButton';
import { PrimaryButton } from '../ui/PrimaryButton';
import { RoundButton } from '../ui/RoundButton';
import { useLeave } from '../ui/useLeave';

export default function CodeScreen() {
  const { draft: id } = useLocalSearchParams<{ draft: string }>();
  const [draft] = useState(() => getDraft(id));
  return draft ? <Finished draft={draft} /> : <Redirect href="/" />;
}

/** The picture on screen is the same file that is shared and saved. */
function makePicture({ kind, text }: Draft) {
  try {
    const code = encode(kind, text);
    if (!code) return null;
    const { png, width, height } = codeImage(code);
    return { uri: writeImage(kind, code.text, png), shape: width / height };
  } catch {
    return null;
  }
}

function Finished({ draft }: { draft: Draft }) {
  const { text, kind, fromText } = draft;
  const insets = useSafeAreaInsets();
  const [picture] = useState(() => makePicture(draft));
  const [kept, setKept] = useState(() => history.find(text, kind)?.kept ?? false);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState<StringKey | null>(null);
  const saving = useRef(false);
  const sharing = useRef(false);
  const leave = useLeave();

  const share = async (uri: string) => {
    // Android refuses a second share while the first is open.
    if (sharing.current) return;
    sharing.current = true;
    setFailure(null);
    const done = await shareImage(uri);
    sharing.current = false;
    if (!done) setFailure('shareFailed');
  };
  const save = async (uri: string) => {
    if (saving.current) return;
    saving.current = true;
    setFailure(null);
    const done = await saveToGallery(uri);
    // Once saved it stays off, so more taps don't fill the gallery with copies.
    saving.current = done;
    setSaved(done);
    if (!done) setFailure('saveFailed');
  };
  const toggleKept = () => {
    const { id } = history.find(text, kind) ?? history.save(text, kind, Date.now());
    history.setKept(id, !kept);
    setKept(!kept);
  };
  const edit = () => leave(() => (fromText ? router.back() : openText({ text, kind })));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.top}>
        <RoundButton icon="back" label={t('back')} onPress={() => leave(router.back)} />
        <Text accessibilityRole="header" style={styles.title}>
          {t('yourCode')}
        </Text>
        <View style={styles.balance} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {picture ? (
          <View style={styles.card}>
            <Image
              accessible
              accessibilityRole="image"
              accessibilityLabel={t('codeImage')}
              source={{ uri: picture.uri }}
              resizeMode="contain"
              style={[styles.picture, { aspectRatio: picture.shape }]}
            />
            {kind === 'qr' && (
              <Text numberOfLines={4} style={styles.text}>
                {text}
              </Text>
            )}
          </View>
        ) : (
          <Text accessibilityRole="alert" style={styles.failure}>
            {t('makeFailed')}
          </Text>
        )}
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        {failure && (
          <Text accessibilityRole="alert" style={styles.failure}>
            {t(failure)}
          </Text>
        )}
        <View style={styles.actions}>
          {picture && (
            <ActionButton
              onPine
              icon={saved ? 'tick' : 'save'}
              label={t(saved ? 'saved' : 'saveImage')}
              onPress={() => void save(picture.uri)}
            />
          )}
          <ActionButton onPine icon="edit" label={t('editText')} onPress={edit} />
          {picture && (
            <ActionButton
              onPine
              icon="keep"
              label={t(kept ? 'kept' : 'keep')}
              filled={kept}
              onPress={toggleKept}
            />
          )}
        </View>
        {picture && (
          <PrimaryButton
            tone="celadon"
            label={t('shareCode')}
            onPress={() => void share(picture.uri)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.pine },
  top: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: colors.white,
    textAlign: 'center',
  },
  balance: { width: 48 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 24 },
  card: {
    alignSelf: 'stretch',
    paddingVertical: 12,
    borderRadius: 32,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  picture: { width: '92%' },
  text: {
    paddingHorizontal: 24,
    paddingBottom: 18,
    fontFamily: fonts.decoded,
    fontSize: 23,
    lineHeight: 32,
    color: colors.pine,
    textAlign: 'center',
  },
  bottom: { paddingHorizontal: 28, gap: 20 },
  actions: { flexDirection: 'row' },
  failure: {
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    color: colors.white,
    textAlign: 'center',
  },
});
