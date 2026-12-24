import { act, fireEvent, screen } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import HistoryScreen from '../app/history';
import CameraScreen from '../app/index';
import ResultScreen from '../app/result/[id]';
import { history } from '../history/db';

let mockCameraProps: Record<string, any> | null = null;
jest.mock('expo-camera', () => ({
  CameraView: (props: Record<string, unknown>) => {
    mockCameraProps = props;
    return null;
  },
  scanFromURLAsync: jest.fn(),
  useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn(), jest.fn()],
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('../history/db', () => ({
  history: require('../history/store').createHistory(require('../testing/memoryDb').memoryDb()),
}));

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const start = (initialUrl: string) =>
  renderRouter(
    {
      _layout: () => <Stack screenOptions={{ headerShown: false }} />,
      index: CameraScreen,
      history: HistoryScreen,
      'result/[id]': ResultScreen,
    },
    { initialUrl }
  );

test('text still opens after its history was cleared', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await start('/');
  await act(async () => {
    mockCameraProps!.onBarcodeScanned({
      data: 'a',
      raw: 'https://example.com/a',
      cornerPoints: [],
    });
  });
  await press('History');
  await press('Clear history');
  await act(async () => alert.mock.calls[0][2]![1].onPress?.());
  expect(history.list()).toHaveLength(0);
  await press('Close');
  await press('example.com/a, Tap for details');
  expect(screen.getByText('https://example.com/a')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Open link' })).toBeTruthy();
  expect(history.list()).toHaveLength(1);
});

test('a scan that no longer exists leads back to one camera screen', async () => {
  await start('/result/9999');
  await act(async () => {});
  expect(screen).toHavePathname('/');
  expect(screen.getByText('Point at a code or any text')).toBeTruthy();
});
