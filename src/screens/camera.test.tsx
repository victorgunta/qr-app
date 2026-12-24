import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { BarcodeScanningResult } from 'expo-camera';
import * as Camera from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { AppState, BackHandler, Linking } from 'react-native';

import CameraScreen from '../app/index';
import { codeTypes } from '../codes/types';
import { openText } from '../drafts';
import { history } from '../history/db';
import { discard } from '../make/files';

let mockCameraProps: Record<string, any> | null = null;
let mockPermission: { granted: boolean; canAskAgain: boolean } | null;
let mockFocused = true;
let mockStarts = true;
const mockRequest = jest.fn();
const mockTakePicture = jest.fn();
const mockRefresh = jest.fn();

jest.mock('expo-camera', () => ({
  CameraView: ({ ref, ...props }: { ref: React.Ref<unknown>; onCameraReady?: () => void }) => {
    mockCameraProps = props;
    require('react').useEffect(() => {
      if (mockStarts) props.onCameraReady?.();
    }, []);
    require('react').useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
    const { View } = require('react-native');
    return <View testID="camera" />;
  },
  scanFromURLAsync: jest.fn(),
  useCameraPermissions: () => [mockPermission, mockRequest, mockRefresh],
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useIsFocused: () => mockFocused,
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../make/files', () => ({ discard: jest.fn() }));
jest.mock('../drafts', () => ({ openText: jest.fn() }));
jest.mock('../history/db', () => ({
  history: {
    save: jest.fn((text: string, type: string) => ({
      id: 7,
      text,
      type,
      scannedAt: 0,
      kept: false,
    })),
  },
}));

const WIFI = 'WIFI:T:WPA;S:Casa;P:secret12;;';
const LINK = 'https://example.com/meniu';
const code = (raw: string, data = raw): BarcodeScanningResult => ({
  type: 'qr',
  data,
  raw,
  cornerPoints: [
    { x: 0, y: 0 },
    { x: 9, y: 0 },
    { x: 9, y: 9 },
    { x: 0, y: 9 },
  ],
  bounds: { origin: { x: 0, y: 0 }, size: { width: 9, height: 9 } },
});
const scan = (raw: string, data?: string) =>
  act(async () => {
    mockCameraProps!.onBarcodeScanned(code(raw, data));
  });
const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

let pressBack: () => boolean | null | undefined;
let becomeActive: () => void;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockCameraProps = null;
  mockPermission = { granted: true, canAskAgain: true };
  mockFocused = true;
  mockStarts = true;
  jest.spyOn(Linking, 'openURL').mockResolvedValue();
  jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
    pressBack = handler as typeof pressBack;
    return { remove: () => (pressBack = () => false) };
  });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
    becomeActive = () => handler('active');
    return { remove: () => {} } as any;
  });
});
afterEach(() => jest.useRealTimers());

test('says where to point, and reads every type', async () => {
  await render(<CameraScreen />);
  expect(screen.getByText('Point at a code or any text')).toBeTruthy();
  expect(mockCameraProps!.barcodeScannerSettings).toEqual({ barcodeTypes: codeTypes });
});

test('one tap copies the exact text', async () => {
  await render(<CameraScreen />);
  await scan(WIFI, 'Casa');
  expect(screen.getByText('Casa')).toBeTruthy();
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenCalledTimes(1);
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith(WIFI);
  expect(screen.getByText('Copied')).toBeTruthy();
  await wait(2000);
  expect(screen.getByText('Copy')).toBeTruthy();
});

test('does not claim to have copied when the phone refuses', async () => {
  jest.mocked(Clipboard.setStringAsync).mockRejectedValueOnce(new Error('denied'));
  await render(<CameraScreen />);
  await scan(LINK);
  await press('Copy');
  expect(screen.queryByText('Copied')).toBeNull();
});

test('a found link is never opened by itself', async () => {
  await render(<CameraScreen />);
  await scan(LINK);
  await wait(10000);
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test('a scan is saved once while it stays in view', async () => {
  await render(<CameraScreen />);
  for (let i = 0; i < 10; i++) {
    await scan(LINK);
    await wait(100);
  }
  expect(history.save).toHaveBeenCalledTimes(1);
  expect(history.save).toHaveBeenCalledWith(LINK, 'qr', expect.any(Number));
});

test('the outline goes when the code leaves the view, and the text stays', async () => {
  await render(<CameraScreen />);
  await scan(LINK);
  expect(screen.getByTestId('outline')).toBeTruthy();
  await wait(800);
  expect(screen.queryByTestId('outline')).toBeNull();
  expect(screen.getByText('example.com/meniu')).toBeTruthy();
});

test('tapping the text opens details', async () => {
  await render(<CameraScreen />);
  await scan(LINK);
  await press('example.com/meniu, Tap for details');
  expect(router.push).toHaveBeenCalledWith('/result/7');
});

test('long text stays on one line', async () => {
  await render(<CameraScreen />);
  await scan(`first\nsecond ${'x'.repeat(2000)}`);
  expect(screen.getByText(/^first second x+$/).props.numberOfLines).toBe(1);
  expect(screen.getByText('Copy')).toBeTruthy();
});

test('back closes the bar, then leaves the app', async () => {
  await render(<CameraScreen />);
  await scan(LINK);
  let handled: unknown;
  await act(async () => {
    handled = pressBack();
  });
  expect(handled).toBe(true);
  expect(screen.queryByText('example.com/meniu')).toBeNull();
  expect(pressBack()).toBe(false);
});

const pick = (width = 100, height = 100) =>
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///a.jpg', width, height }],
  } as ImagePicker.ImagePickerSuccessResult);

test('photo with a code', async () => {
  pick();
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([code(LINK)]);
  await render(<CameraScreen />);
  await press('Photos');
  expect(Camera.scanFromURLAsync).toHaveBeenCalledWith('file:///a.jpg', codeTypes);
  expect(screen.getByText('example.com/meniu')).toBeTruthy();
  expect(screen.queryByTestId('outline')).toBeNull();
  expect(history.save).toHaveBeenCalledWith(LINK, 'qr', expect.any(Number));
});

test('photo without a code goes on to its text', async () => {
  pick(30, 40);
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([]);
  await render(<CameraScreen />);
  await press('Photos');
  const photo = { uri: 'file:///a.jpg', width: 30, height: 40 };
  expect(openText).toHaveBeenCalledWith({ text: '', kind: 'qr', photo });
});

test('unreadable photo', async () => {
  pick();
  jest.mocked(Camera.scanFromURLAsync).mockRejectedValue(new Error('bad file'));
  await render(<CameraScreen />);
  await press('Photos');
  expect(screen.getByText("This photo can't be read. Try another one.")).toBeTruthy();
  await wait(4000);
  expect(screen.queryByText("This photo can't be read. Try another one.")).toBeNull();
});

test('cancelled picker', async () => {
  jest
    .mocked(ImagePicker.launchImageLibraryAsync)
    .mockResolvedValue({ canceled: true, assets: null });
  await render(<CameraScreen />);
  await scan(LINK);
  await press('Photos');
  expect(Camera.scanFromURLAsync).not.toHaveBeenCalled();
  expect(screen.getByText('example.com/meniu')).toBeTruthy();
  expect(screen.queryByText(/Try another one/)).toBeNull();
});

test('camera refused once', async () => {
  mockPermission = { granted: false, canAskAgain: true };
  await render(<CameraScreen />);
  expect(screen.queryByTestId('camera')).toBeNull();
  await press('Allow camera');
  expect(mockRequest).toHaveBeenCalled();
});

test('camera refused for good still reads photos', async () => {
  mockPermission = { granted: false, canAskAgain: false };
  pick();
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([code(LINK)]);
  await render(<CameraScreen />);
  await press('Open settings');
  expect(Linking.openSettings).toHaveBeenCalled();
  await press('Photos');
  expect(screen.getByText('example.com/meniu')).toBeTruthy();
});

test('allowed later in settings', async () => {
  mockPermission = { granted: false, canAskAgain: false };
  const view = await render(<CameraScreen />);
  await act(async () => becomeActive());
  expect(mockRefresh).toHaveBeenCalled();
  mockPermission = { granted: true, canAskAgain: true };
  await view.rerender(<CameraScreen />);
  expect(screen.getByTestId('camera')).toBeTruthy();
});

test('nothing flashes while the permission is being read', async () => {
  mockPermission = null;
  await render(<CameraScreen />);
  expect(screen.queryByText('Allow the camera to scan codes')).toBeNull();
});

test('light turns on and off', async () => {
  await render(<CameraScreen />);
  await press('Turn on the light');
  expect(mockCameraProps!.enableTorch).toBe(true);
  await press('Turn off the light');
  expect(mockCameraProps!.enableTorch).toBe(false);
});

test('camera stops while another screen is on top', async () => {
  mockFocused = false;
  await render(<CameraScreen />);
  expect(screen.queryByTestId('camera')).toBeNull();
});

test('history and credit open', async () => {
  await render(<CameraScreen />);
  await press('History');
  expect(router.push).toHaveBeenCalledWith('/history');
  await fireEvent.press(screen.getByRole('link', { name: 'crafted by dotdesignmedia.ro' }));
  expect(Linking.openURL).toHaveBeenCalledWith('https://dotdesignmedia.ro');
});

test('a code the person cannot see does not take the bar', async () => {
  await render(<CameraScreen />);
  await fireEvent(screen.getByTestId('sheet'), 'layout', { nativeEvent: { layout: { y: 600 } } });
  const at = (raw: string, x: number, y: number) =>
    act(async () => {
      mockCameraProps!.onBarcodeScanned({
        ...code(raw),
        cornerPoints: [
          { x, y },
          { x: x + 40, y },
          { x: x + 40, y: y + 40 },
          { x, y: y + 40 },
        ],
      });
    });
  await at('left of the screen', -120, 300);
  await at('behind the sheet', 150, 640);
  expect(screen.queryByText('Copy')).toBeNull();
  expect(history.save).not.toHaveBeenCalled();
  await at('in view', 150, 300);
  expect(screen.getByText('in view')).toBeTruthy();
});

test('a scan still shows when it cannot be saved', async () => {
  jest.mocked(history.save).mockImplementationOnce(() => {
    throw new Error('disk is full');
  });
  await render(<CameraScreen />);
  await scan(LINK);
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith(LINK);
});

test('a barcode shows after two reads and copies its number', async () => {
  await render(<CameraScreen />);
  const read = () =>
    act(async () => {
      mockCameraProps!.onBarcodeScanned({ ...code('5941234567899'), type: 'ean13' });
    });
  await read();
  expect(screen.queryByText('Copy')).toBeNull();
  await read();
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith('5941234567899');
  expect(history.save).toHaveBeenCalledWith('5941234567899', 'ean13', expect.any(Number));
});

test('a barcode in a photo is read at once, from its numeric type', async () => {
  pick();
  const fromPhoto = { ...code('5941234567899'), type: 32 as unknown as string };
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([fromPhoto]);
  await render(<CameraScreen />);
  await press('Photos');
  expect(screen.getByText('5941234567899')).toBeTruthy();
  expect(history.save).toHaveBeenCalledWith('5941234567899', 'ean13', expect.any(Number));
});

test('the shutter opens the text in the photo', async () => {
  mockTakePicture.mockResolvedValue({ uri: 'file:///p.jpg', width: 300, height: 400 });
  await render(<CameraScreen />);
  await press('Take a photo of the text');
  const photo = { uri: 'file:///p.jpg', width: 300, height: 400 };
  expect(openText).toHaveBeenCalledWith({ text: '', kind: 'qr', photo });
});

test('two quick taps on the shutter take one photo', async () => {
  let finish: (photo: unknown) => void = () => {};
  mockTakePicture.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await render(<CameraScreen />);
  await press('Take a photo of the text');
  await press('Take a photo of the text');
  await act(async () => finish({ uri: 'file:///p.jpg', width: 3, height: 4 }));
  expect(mockTakePicture).toHaveBeenCalledTimes(1);
  expect(openText).toHaveBeenCalledTimes(1);
});

test('a photo that fails says so, and the shutter works again', async () => {
  mockTakePicture.mockRejectedValueOnce(new Error('busy'));
  mockTakePicture.mockResolvedValueOnce({ uri: 'file:///p.jpg', width: 3, height: 4 });
  await render(<CameraScreen />);
  await press('Take a photo of the text');
  expect(screen.getByText("This photo can't be read. Try another one.")).toBeTruthy();
  await press('Take a photo of the text');
  expect(openText).toHaveBeenCalledTimes(1);
});

test('type opens an empty text', async () => {
  await render(<CameraScreen />);
  await press('Type');
  expect(openText).toHaveBeenCalledWith({ text: '', kind: 'qr' });
});

test('without the camera there is no shutter, but typing works', async () => {
  mockPermission = { granted: false, canAskAgain: false };
  await render(<CameraScreen />);
  expect(screen.queryByRole('button', { name: 'Take a photo of the text' })).toBeNull();
  await press('Type');
  expect(openText).toHaveBeenCalled();
});

const shutter = () => screen.getByRole('button', { name: 'Take a photo of the text' });
const PHOTO = { uri: 'file:///p.jpg', width: 3, height: 4 };

test('the shutter waits for the camera to start', async () => {
  mockStarts = false;
  mockTakePicture.mockResolvedValue(PHOTO);
  await render(<CameraScreen />);
  expect(shutter().props.accessibilityState.disabled).toBe(true);
  await act(async () => mockCameraProps!.onCameraReady());
  expect(shutter().props.accessibilityState.disabled).toBe(false);
});

test('a camera that never answers does not block the shutter for good', async () => {
  mockTakePicture.mockReturnValueOnce(new Promise(() => {}));
  mockTakePicture.mockResolvedValueOnce(PHOTO);
  await render(<CameraScreen />);
  await fireEvent.press(shutter());
  expect(shutter().props.accessibilityState).toMatchObject({ busy: true });
  await wait(10000);
  expect(screen.getByText("This photo can't be read. Try another one.")).toBeTruthy();
  await fireEvent.press(shutter());
  expect(openText).toHaveBeenCalledTimes(1);
});

test('a photo that arrives after leaving the screen is dropped', async () => {
  let finish: (photo: unknown) => void = () => {};
  mockTakePicture.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  const view = await render(<CameraScreen />);
  await fireEvent.press(shutter());
  mockFocused = false;
  await view.rerender(<CameraScreen />);
  await act(async () => finish(PHOTO));
  expect(openText).not.toHaveBeenCalled();
  expect(discard).toHaveBeenCalledWith('file:///p.jpg');
});

test('a photo with a code still offers its text', async () => {
  pick(30, 40);
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([code(LINK)]);
  await render(<CameraScreen />);
  await press('Photos');
  await press('Use the text in the photo');
  const photo = { uri: 'file:///a.jpg', width: 30, height: 40 };
  expect(openText).toHaveBeenCalledWith({ text: '', kind: 'qr', photo });
  expect(discard).not.toHaveBeenCalled();
  expect(screen.queryByText('Use the text in the photo')).toBeNull();
});

test('the photo goes when its code is closed', async () => {
  pick(30, 40);
  jest.mocked(Camera.scanFromURLAsync).mockResolvedValue([code(LINK)]);
  await render(<CameraScreen />);
  await press('Photos');
  expect(discard).not.toHaveBeenCalled();
  await act(async () => {
    pressBack();
  });
  expect(discard).toHaveBeenCalledWith('file:///a.jpg');
  expect(screen.queryByText('Use the text in the photo')).toBeNull();
});

test('a live code offers no photo text', async () => {
  await render(<CameraScreen />);
  await scan(LINK);
  expect(screen.queryByText('Use the text in the photo')).toBeNull();
});
