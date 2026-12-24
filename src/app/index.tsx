import {
  CameraView,
  scanFromURLAsync,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { codeTypes, readType } from '../codes/types';
import { openText, type Photo } from '../drafts';
import { history } from '../history/db';
import { discard } from '../make/files';
import {
  dismiss,
  fromPhoto,
  isOnScreen,
  nothingFound,
  seen,
  type FoundState,
  type SeenCode,
} from '../scan/found';
import { withinTime } from '../scan/withinTime';
import { decodedText, nearestToCentre } from '../scan/read';
import { t } from '../strings';
import { colors, fonts, radius } from '../theme';
import { CaptureRow } from '../ui/CaptureRow';
import { CodeOutline } from '../ui/CodeOutline';
import { Credit } from '../ui/Credit';
import { FoundBar } from '../ui/FoundBar';
import { PrimaryButton } from '../ui/PrimaryButton';
import { RoundButton } from '../ui/RoundButton';
import { useLeave } from '../ui/useLeave';

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const sheetTop = useRef(height);
  const focused = useIsFocused();
  const [permission, requestPermission, refreshPermission] = useCameraPermissions();
  const { found, outlined, update } = useFoundCode();
  const [message, setMessage] = useState<string | null>(null);
  const [light, setLight] = useState(false);
  const camera = useRef<CameraView>(null);
  const showCamera = Boolean(permission?.granted && focused);
  const [ready, setReady] = useState(false);
  const [taking, setTaking] = useState(false);
  // Goes up when a photo is no longer wanted: a new one was started, or the screen was left.
  const attempt = useRef(0);
  const [codePhoto, setCodePhoto] = useState<{ photo: Photo; text: string } | null>(null);
  const leave = useLeave();

  useEffect(() => {
    if (showCamera) return;
    attempt.current++;
    setReady(false);
    setTaking(false);
  }, [showCamera]);

  // The person may allow the camera in the phone's settings and come back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const close = () => update((state) => dismiss(state, Date.now()));
  const text = found.current?.text ?? null;

  useEffect(() => {
    if (!focused || text === null) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [focused, text]);

  const onScan = (result: BarcodeScanningResult) => {
    const code = readCode(result);
    if (!isOnScreen(code.corners, width, sheetTop.current)) return;
    update((state) => seen(state, code, Date.now()));
  };

  // Saved again here because the history may have been cleared since the scan.
  const open = (scanned: SeenCode) =>
    leave(() => {
      const { id } = history.save(scanned.text, scanned.type, Date.now());
      router.push(`/result/${id}`);
    });

  const readPhoto = async () => {
    setMessage(null);
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (picked.canceled) return;
      const { uri, width, height } = picked.assets[0];
      const result = nearestToCentre(await scanFromURLAsync(uri, codeTypes), width, height);
      const photo = { uri, width, height };
      if (!result) return leave(() => openText({ text: '', kind: 'qr', photo }));
      const { text, type } = readCode(result);
      update(() => fromPhoto(text, type, Date.now()));
      setCodePhoto({ photo, text });
    } catch {
      setMessage(t('photoFailed'));
    }
  };

  // A photo with a code may hold text too. It is kept while its code shows, then deleted.
  const photoText = codePhoto && codePhoto.text === text ? codePhoto.photo : null;
  useEffect(() => {
    if (!codePhoto || photoText) return;
    discard(codePhoto.photo.uri);
    setCodePhoto(null);
  }, [codePhoto, photoText]);

  const takePhoto = async () => {
    if (taking || !ready) return;
    const id = ++attempt.current;
    setTaking(true);
    setMessage(null);
    try {
      const { uri, width, height } = await withinTime(
        camera.current!.takePictureAsync(),
        10000,
        (late) => discard(late.uri)
      );
      if (id !== attempt.current) return discard(uri);
      leave(() => openText({ text: '', kind: 'qr', photo: { uri, width, height } }));
    } catch {
      if (id === attempt.current) setMessage(t('photoFailed'));
    } finally {
      if (id === attempt.current) setTaking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      {showCamera && (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: codeTypes }}
          onCameraReady={() => setReady(true)}
          onBarcodeScanned={onScan}
          enableTorch={light}
        />
      )}
      {outlined && found.current && <CodeOutline corners={found.current.corners} />}

      <View style={[styles.top, { top: insets.top + 12 }]}>
        {permission?.granted ? (
          <RoundButton
            icon="light"
            label={t(light ? 'lightOff' : 'lightOn')}
            active={light}
            onPress={() => setLight(!light)}
          />
        ) : (
          <View />
        )}
        <RoundButton
          icon="history"
          label={t('history')}
          onPress={() => leave(() => router.push('/history'))}
        />
      </View>

      <View style={styles.space} pointerEvents="none" />

      {message ? (
        <Text accessibilityRole="alert" style={styles.message}>
          {message}
        </Text>
      ) : (
        found.current && (
          <>
            {photoText && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('usePhotoText')}
                onPress={() =>
                  leave(() => {
                    setCodePhoto(null);
                    openText({ text: '', kind: 'qr', photo: photoText });
                  })
                }
                style={({ pressed }) => [styles.photoText, pressed && { opacity: 0.7 }]}>
                <Text style={styles.photoTextLabel}>{t('usePhotoText')}</Text>
              </Pressable>
            )}
            <FoundBar
              text={found.current.text}
              onOpen={() => open(found.current!)}
              onClose={close}
            />
          </>
        )
      )}

      <View
        testID="sheet"
        onLayout={({ nativeEvent }) => {
          sheetTop.current = nativeEvent.layout.y;
        }}
        style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}>
        {permission && !permission.granted ? (
          <View style={styles.ask}>
            <Text accessibilityRole="header" style={styles.askTitle}>
              {t('cameraTitle')}
            </Text>
            <Text style={styles.askBody}>{t('cameraBody')}</Text>
            {permission.canAskAgain ? (
              <PrimaryButton label={t('allowCamera')} onPress={requestPermission} />
            ) : (
              <PrimaryButton label={t('openSettings')} onPress={() => Linking.openSettings()} />
            )}
          </View>
        ) : (
          <Text accessibilityRole="header" style={styles.point}>
            {t('point')}
          </Text>
        )}
        <CaptureRow
          onPhotos={() => void readPhoto()}
          onType={() => leave(() => openText({ text: '', kind: 'qr' }))}
          shutter={
            permission?.granted
              ? { onPress: () => void takePhoto(), ready, busy: taking }
              : undefined
          }
        />
        <Credit />
      </View>
    </View>
  );
}

function readCode(result: BarcodeScanningResult): SeenCode {
  return {
    text: decodedText(result),
    // Only known types are asked for, so the fallback is never expected.
    type: readType(result.type) ?? 'qr',
    corners: result.cornerPoints,
  };
}

/** Keeps the current code, saves each new one once, and knows whether to outline it. */
function useFoundCode() {
  const latest = useRef(nothingFound);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [found, setFound] = useState(nothingFound);
  const [outlined, setOutlined] = useState(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (change: (state: FoundState) => FoundState) => {
    const before = latest.current;
    const after = change(before);
    if (after === before) return;
    latest.current = after;
    setFound(after);
    if (after.current && after.current.text !== before.current?.text) {
      try {
        history.save(after.current.text, after.current.type, Date.now());
      } catch {
        // A full phone must not stop the text from being shown and copied.
      }
    }
    if (after.current !== before.current) {
      clearTimeout(timer.current);
      setOutlined(after.current !== null);
      if (after.current) timer.current = setTimeout(() => setOutlined(false), 800);
    }
  };

  return { found, outlined, update };
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.pine },
  top: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  space: { flex: 1 },
  photoText: {
    alignSelf: 'center',
    minHeight: 48,
    marginBottom: 12,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor: colors.pine,
    justifyContent: 'center',
  },
  photoTextLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  message: {
    marginHorizontal: 20,
    paddingHorizontal: 26,
    paddingVertical: 22,
    borderRadius: 40,
    backgroundColor: colors.white,
    elevation: 16,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    color: colors.pine,
    textAlign: 'center',
  },
  sheet: {
    marginTop: 32,
    paddingTop: 26,
    paddingHorizontal: 28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  point: { fontFamily: fonts.semibold, fontSize: 18, color: colors.pine, textAlign: 'center' },
  ask: { alignSelf: 'stretch', gap: 12 },
  askTitle: { fontFamily: fonts.decoded, fontSize: 26, lineHeight: 32, color: colors.pine },
  askBody: {
    marginBottom: 8,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
});
