import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { Linking, Share } from 'react-native';

import ResultScreen from '../app/result/[id]';
import type { CodeType } from '../codes/types';
import { openCode } from '../drafts';
import { history } from '../history/db';

let mockId = '1';
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  router: { back: jest.fn() },
  Redirect: ({ href }: { href: string }) => {
    const { Text } = require('react-native');
    return <Text>{`redirect to ${href}`}</Text>;
  },
  useLocalSearchParams: () => ({ id: mockId }),
}));
jest.mock('../history/db', () => ({
  history: require('../history/store').createHistory(require('../testing/memoryDb').memoryDb()),
}));

jest.mock('../drafts', () => ({ openCode: jest.fn() }));

const WIFI = 'WIFI:T:WPA;S:Casa;P:secret12;;';
const open = async (text: string, type: CodeType = 'qr') => {
  mockId = String(history.save(text, type, 1).id);
  await render(<ResultScreen />);
};
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Linking, 'openURL').mockResolvedValue();
  jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
});

test('link shows its full address and opens only on tap', async () => {
  await open('https://google.com@evil.example/x');
  expect(screen.getByText('evil.example/x')).toBeTruthy();
  expect(screen.getByText('https://google.com@evil.example/x')).toBeTruthy();
  expect(screen.getByText('Check the address before you open it.')).toBeTruthy();
  expect(Linking.openURL).not.toHaveBeenCalled();
  await press('Open link');
  expect(Linking.openURL).toHaveBeenCalledWith('https://google.com@evil.example/x');
});

test.each([
  ['tel:0245123456', 'Call'],
  ['mailto:a@b.ro', 'Write'],
])('%s offers %s', async (text, action) => {
  await open(text);
  await press(action);
  expect(Linking.openURL).toHaveBeenCalledWith(text);
});

test('wifi', async () => {
  await open(WIFI);
  expect(screen.getByText('Casa')).toBeTruthy();
  expect(screen.getByText('Wi-Fi network')).toBeTruthy();
  await press('Copy password');
  expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith('secret12');
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith(WIFI);
});

test('open wifi', async () => {
  await open('WIFI:T:nopass;S:Cafe;;');
  expect(screen.getByText('This network has no password.')).toBeTruthy();
  expect(screen.queryByText('Copy password')).toBeNull();
});

test('plain text has no open action', async () => {
  await open('javascript:alert(1)');
  for (const action of ['Open link', 'Call', 'Write'])
    expect(screen.queryByText(action)).toBeNull();
});

test('copied shows only on the button that was used', async () => {
  await open(WIFI);
  await press('Copy password');
  expect(screen.getAllByText('Copied')).toHaveLength(1);
  expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
});

test('nothing can open it', async () => {
  jest.mocked(Linking.openURL).mockRejectedValue(new Error('no app'));
  await open('tel:0245123456');
  await press('Call');
  expect(screen.getByText('No app on this phone can open this.')).toBeTruthy();
});

test('share sends the exact text', async () => {
  await open('  spaced\ttext ');
  await press('Share');
  expect(Share.share).toHaveBeenCalledWith({ message: '  spaced\ttext ' });
});

test('keep toggles', async () => {
  await open('keep me');
  await press('Keep');
  expect(history.get(Number(mockId))?.kept).toBe(true);
  await press('Kept');
  expect(history.get(Number(mockId))?.kept).toBe(false);
  expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy();
});

test.each(['9999', 'abc'])('missing scan %s returns to the camera', async (id) => {
  mockId = id;
  await render(<ResultScreen />);
  expect(screen.getByText('redirect to /')).toBeTruthy();
});

test('a barcode shows its type and number, and nothing to open', async () => {
  await open('5941234567899', 'ean13');
  expect(screen.getByText('5941234567899')).toBeTruthy();
  expect(screen.getByText('EAN-13')).toBeTruthy();
  for (const action of ['Open link', 'Call', 'Write'])
    expect(screen.queryByText(action)).toBeNull();
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith('5941234567899');
});

test.each([
  ['5941234567899', 'ean13'],
  ['RAFT-1', 'code128'],
  [WIFI, 'qr'],
] as [string, 'ean13' | 'code128' | 'qr'][])(
  '%s can be shown as a code again',
  async (text, type) => {
    await open(text, type);
    await press('Code');
    expect(openCode).toHaveBeenCalledWith({ text, kind: type });
  }
);

test.each([
  ['5941234567899', 'upc_a'],
  [' spaces kept ', 'qr'],
  ['x'.repeat(2400), 'qr'],
] as [string, CodeType][])('no code is offered when it would differ: %#', async (text, type) => {
  await open(text, type);
  expect(screen.queryByRole('button', { name: 'Code' })).toBeNull();
});
