import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import CodeScreen from '../app/code';
import { openText, type Draft } from '../drafts';
import { history } from '../history/db';
import { saveToGallery, shareImage, writeImage } from '../make/files';

let mockDraft: Draft | null;
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  router: { back: jest.fn() },
  Redirect: () => {
    const { Text } = require('react-native');
    return <Text>redirected</Text>;
  },
  useLocalSearchParams: () => ({ draft: '1' }),
}));
jest.mock('../drafts', () => ({ getDraft: () => mockDraft, openText: jest.fn() }));
jest.mock('../make/files', () => ({
  writeImage: jest.fn(() => 'file:///cache/qr-code-1.png'),
  saveToGallery: jest.fn(),
  shareImage: jest.fn(),
}));
jest.mock('../history/db', () => ({
  history: require('../history/store').createHistory(require('../testing/memoryDb').memoryDb()),
}));

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  mockDraft = { text: 'Salut', kind: 'qr', fromText: true };
  jest.mocked(writeImage).mockReturnValue('file:///cache/qr-code-1.png');
  jest.mocked(saveToGallery).mockResolvedValue(true);
  jest.mocked(shareImage).mockResolvedValue(true);
  history.list().forEach(({ id }) => history.setKept(id, false));
  history.clear();
});

test('shows the very file that is shared and saved', async () => {
  await render(<CodeScreen />);
  const picture = screen.getByRole('image', { name: 'The finished code' });
  expect(picture.props.source).toEqual({ uri: 'file:///cache/qr-code-1.png' });
  expect(screen.getByText('Salut')).toBeTruthy();
  await press('Share code');
  expect(shareImage).toHaveBeenCalledWith('file:///cache/qr-code-1.png');
  await press('Save image');
  expect(saveToGallery).toHaveBeenCalledWith('file:///cache/qr-code-1.png');
  expect(screen.getByRole('button', { name: 'Saved' })).toBeTruthy();
});

test('saving twice does not fill the gallery with copies', async () => {
  await render(<CodeScreen />);
  await press('Save image');
  await press('Saved');
  expect(saveToGallery).toHaveBeenCalledTimes(1);
});

test('two quick taps save once', async () => {
  let finish: (saved: boolean) => void = () => {};
  jest.mocked(saveToGallery).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await render(<CodeScreen />);
  await press('Save image');
  await press('Save image');
  await act(async () => finish(true));
  expect(saveToGallery).toHaveBeenCalledTimes(1);
});

test('a failed save says so', async () => {
  jest.mocked(saveToGallery).mockResolvedValue(false);
  await render(<CodeScreen />);
  await press('Save image');
  expect(screen.getByText("The image couldn't be saved.")).toBeTruthy();
  expect(screen.queryByText('Saved')).toBeNull();
});

test('a failed share says so', async () => {
  jest.mocked(shareImage).mockResolvedValue(false);
  await render(<CodeScreen />);
  await press('Share code');
  expect(screen.getByText("The code couldn't be shared.")).toBeTruthy();
});

test('keep puts it in the history with its type', async () => {
  mockDraft = { text: '5941234567899', kind: 'ean13', fromText: true };
  await render(<CodeScreen />);
  expect(history.list()).toHaveLength(0);
  await press('Keep');
  expect(history.list()).toMatchObject([{ text: '5941234567899', type: 'ean13', kept: true }]);
  await press('Kept');
  expect(history.list()).toMatchObject([{ kept: false }]);
});

test('a code that is already kept says so', async () => {
  history.setKept(history.save('Salut', 'qr', 1).id, true);
  await render(<CodeScreen />);
  expect(screen.getByRole('button', { name: 'Kept' })).toBeTruthy();
});

test('edit goes back to the text it came from', async () => {
  await render(<CodeScreen />);
  await press('Edit text');
  expect(router.back).toHaveBeenCalled();
  expect(openText).not.toHaveBeenCalled();
});

test('edit opens the text when the code came from the history', async () => {
  mockDraft = { text: 'Salut', kind: 'qr' };
  await render(<CodeScreen />);
  await press('Edit text');
  expect(openText).toHaveBeenCalledWith({ text: 'Salut', kind: 'qr' });
});

test('says so when the picture cannot be made', async () => {
  jest.mocked(writeImage).mockImplementation(() => {
    throw new Error('full');
  });
  await render(<CodeScreen />);
  expect(screen.getByText("The code couldn't be made.")).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Share code' })).toBeNull();
});

test('a missing draft goes back to the camera', async () => {
  mockDraft = null;
  await render(<CodeScreen />);
  expect(screen.getByText('redirected')).toBeTruthy();
});

test('keeping a QR code does not touch a barcode with the same text', async () => {
  const ean = history.save('5941234567899', 'ean13', 1);
  history.setKept(ean.id, true);
  mockDraft = { text: '5941234567899', kind: 'qr', fromText: true };
  await render(<CodeScreen />);
  await press('Keep');
  expect(history.find('5941234567899', 'qr')).toMatchObject({ kept: true });
  expect(history.get(ean.id)).toMatchObject({ type: 'ean13', kept: true });
});

test('two quick taps on Share leave no false failure', async () => {
  let finish: (shared: boolean) => void = () => {};
  jest.mocked(shareImage).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  jest.mocked(shareImage).mockResolvedValue(false);
  await render(<CodeScreen />);
  await press('Share code');
  await press('Share code');
  await act(async () => finish(true));
  expect(shareImage).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("The code couldn't be shared.")).toBeNull();
  await press('Share code');
  expect(shareImage).toHaveBeenCalledTimes(2);
});

test('two quick taps on Back go back once', async () => {
  await render(<CodeScreen />);
  await press('Back');
  await press('Back');
  expect(router.back).toHaveBeenCalledTimes(1);
});
