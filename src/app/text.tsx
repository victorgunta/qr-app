import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDraft, openCode, type Draft, type Photo } from '../drafts';
import { check } from '../make/encode';
import { discard } from '../make/files';
import { suggest } from '../make/suggest';
import { toggleLine, type Line } from '../read/lines';
import { readText } from '../read/readText';
import { t } from '../strings';
import { colors, fonts, radius } from '../theme';
import { CopyButton } from '../ui/CopyButton';
import { KindPicker } from '../ui/KindPicker';
import { PhotoLines } from '../ui/PhotoLines';
import { PrimaryButton } from '../ui/PrimaryButton';
import { RoundButton } from '../ui/RoundButton';
import { useLeave } from '../ui/useLeave';

export default function TextScreen() {
  const { draft: id } = useLocalSearchParams<{ draft: string }>();
  const [draft] = useState(() => getDraft(id));
  return draft ? <Editor draft={draft} /> : <Redirect href="/" />;
}

function Editor({ draft: { photo, ...start } }: { draft: Draft }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(start.text);
  const [kind, setKind] = useState(start.kind);
  const [acts, setActs] = useState<boolean | null>(null);
  const [made, setMade] = useState(start.text);
  const reading = useLines(photo);
  const leave = useLeave();

  const { text: ready, problem, warning } = check(kind, text);
  const suggestion = kind === 'qr' ? suggest(text) : null;
  const acting = suggestion !== null && (acts ?? suggestion.on);
  const note = problem ?? warning;

  const make = () =>
    leave(() => {
      setMade(text);
      openCode({ text: acting ? suggestion.encoded : ready, kind, fromText: true });
    });

  const unsaved = text.trim() !== '' && text !== made;
  const close = () => {
    if (!unsaved) return leave(router.back);
    Alert.alert(t('discardTitle'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('discard'), style: 'destructive', onPress: () => leave(router.back) },
    ]);
  };
  // Only while this screen is in front, or Back on the finished code would ask too.
  useFocusEffect(
    useCallback(() => {
      if (!unsaved) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        close();
        return true;
      });
      return () => subscription.remove();
    }, [unsaved])
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar style="light" />
      {photo && (
        <View style={styles.photo}>
          <PhotoLines
            photo={photo}
            lines={reading.lines}
            top={insets.top + 72}
            text={text}
            onToggle={(line) => setText(toggleLine(text, line))}
          />
        </View>
      )}
      <View
        style={
          photo
            ? [styles.over, { top: insets.top + 12 }]
            : [styles.above, { paddingTop: insets.top + 12 }]
        }>
        <RoundButton icon="close" label={t('close')} onPress={close} />
      </View>

      <View style={[styles.sheet, photo ? styles.withPhoto : { flex: 1 }]}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={photo && styles.shrink}
          contentContainerStyle={styles.content}>
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.title}>
              {t('textTitle')}
            </Text>
            {ready !== '' && <CopyButton text={text.trim()} />}
          </View>
          <TextInput
            accessibilityLabel={t('textLabel')}
            multiline
            autoFocus={!photo}
            autoCapitalize="none"
            autoCorrect={false}
            value={text}
            onChangeText={setText}
            style={styles.input}
          />
          {note ? (
            <Text accessibilityLiveRegion="polite" style={[styles.hint, styles.note]}>
              {t(note.key, note.value)}
            </Text>
          ) : (
            photo && (
              <Text accessibilityLiveRegion="polite" style={styles.hint}>
                {t(reading.message)}
              </Text>
            )
          )}
          <KindPicker kind={kind} onChange={setKind} />
          {suggestion && (
            <View style={styles.option}>
              <Text style={styles.optionText}>{t(suggestion.label)}</Text>
              <Switch
                accessible
                accessibilityRole="switch"
                accessibilityLabel={t(suggestion.label)}
                value={acting}
                onValueChange={setActs}
                trackColor={{ true: colors.celadon, false: '#C9D3CF' }}
                thumbColor={acting ? colors.pine : colors.white}
              />
            </View>
          )}
        </ScrollView>
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
          <PrimaryButton
            label={t('makeCode')}
            disabled={ready === '' || problem !== null}
            onPress={make}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Reads the photo once, and deletes it when the screen closes. */
function useLines(photo?: Photo) {
  type State = { lines: Line[]; message: 'reading' | 'textHint' | 'noText' | 'photoFailed' };
  const [state, setState] = useState<State>({ lines: [], message: 'reading' });
  const uri = photo?.uri;

  useEffect(() => {
    if (!uri) return;
    let closed = false;
    readText(uri).then(
      (lines) => !closed && setState({ lines, message: lines.length > 0 ? 'textHint' : 'noText' }),
      () => !closed && setState({ lines: [], message: 'photoFailed' })
    );
    return () => {
      closed = true;
      discard(uri);
    };
  }, [uri]);

  return state;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.pine },
  photo: { flex: 1, minHeight: 90 },
  over: { position: 'absolute', left: 20 },
  above: { paddingHorizontal: 20, paddingBottom: 20, flexDirection: 'row' },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.white,
  },
  withPhoto: { flexShrink: 1, maxHeight: '62%', marginTop: -24 },
  shrink: { flexGrow: 0, flexShrink: 1 },
  content: { paddingTop: 24, paddingBottom: 12, paddingHorizontal: 28, gap: 14 },
  bottom: { paddingTop: 8, paddingHorizontal: 28 },
  head: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 18, color: colors.pine },
  input: {
    minHeight: 104,
    maxHeight: 180,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: colors.mist,
    fontFamily: fonts.decoded,
    fontSize: 22,
    lineHeight: 32,
    color: colors.pine,
    textAlignVertical: 'top',
  },
  hint: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted },
  note: { fontFamily: fonts.medium, color: colors.pine },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  optionText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.pine },
});
