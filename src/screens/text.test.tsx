import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import TextScreen from '../app/text';
import { router } from 'expo-router';
import { Alert, BackHandler } from 'react-native';

import { openCode, type Draft } from '../drafts';
import { discard } from '../make/files';
import { readText } from '../read/readText';

let mockDraft: Draft | null;
const mockFocusEffects = new Set<() => void>();
/** Coming back from the next screen. */
const comeBack = () => act(async () => mockFocusEffects.forEach((effect) => effect()));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void) => {
    mockFocusEffects.add(effect);
    require('react').useEffect(effect, [effect]);
  },
  router: { back: jest.fn() },
  Redirect: () => {
    const { Text } = require('react-native');
    return <Text>redirected</Text>;
  },
  useLocalSearchParams: () => ({ draft: '1' }),
}));
jest.mock('../drafts', () => ({ getDraft: () => mockDraft, openCode: jest.fn() }));
jest.mock('../make/files', () => ({ discard: jest.fn() }));
jest.mock('../read/readText', () => ({ readText: jest.fn() }));

const photo = { uri: 'file:///a.jpg', width: 1000, height: 1500 };
const frame = (y: number) => ({ x: 100, y, width: 600, height: 60 });
const LINES = [
  { text: 'Brutăria Florilor', frame: frame(100) },
  { text: 'Str. Florilor 12', frame: frame(200) },
  { text: '0245 123 456', frame: frame(300) },
];
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.press(screen.getByRole('radio', { name }));
const box = () => screen.getByLabelText('Text');
const type = (text: string) => fireEvent.changeText(box(), text);
const canMake = () =>
  !screen.getByRole('button', { name: 'Make the code' }).props.accessibilityState?.disabled;

beforeEach(() => {
  jest.clearAllMocks();
  mockFocusEffects.clear();
  mockDraft = { text: '', kind: 'qr' };
  jest.mocked(readText).mockResolvedValue(LINES);
});

test('typed text becomes a code', async () => {
  await render(<TextScreen />);
  expect(readText).not.toHaveBeenCalled();
  expect(canMake()).toBe(false);
  await type('Salut, lume');
  expect(canMake()).toBe(true);
  await press('Make the code');
  expect(openCode).toHaveBeenCalledWith({ text: 'Salut, lume', kind: 'qr', fromText: true });
});

test('tapped lines go into the text, and edits survive', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  await render(<TextScreen />);
  await press('Str. Florilor 12');
  await type('Str. Florilor 14');
  await press('0245 123 456');
  expect(box().props.value).toBe('Str. Florilor 14\n0245 123 456');
  await press('0245 123 456');
  expect(box().props.value).toBe('Str. Florilor 14');
});

test('a picked line says it is picked', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  await render(<TextScreen />);
  const state = () =>
    screen.getByRole('button', { name: 'Str. Florilor 12' }).props.accessibilityState.selected;
  expect(state()).toBe(false);
  await press('Str. Florilor 12');
  expect(state()).toBe(true);
});

test('copy takes the text without making a code', async () => {
  await render(<TextScreen />);
  expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
  await type('Salut');
  await press('Copy');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith('Salut');
});

test('a photo without text leaves room to type', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  jest.mocked(readText).mockResolvedValue([]);
  await render(<TextScreen />);
  expect(screen.getByText('No text in this photo. You can type it here.')).toBeTruthy();
  await type('a');
  expect(canMake()).toBe(true);
});

test('a reader that fails leaves room to type', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  jest.mocked(readText).mockRejectedValue(new Error('no module'));
  await render(<TextScreen />);
  expect(screen.getByText(/^This photo can't be read/)).toBeTruthy();
  await type('a');
  expect(canMake()).toBe(true);
});

test('says when it is reading', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  let finish: (lines: typeof LINES) => void = () => {};
  jest.mocked(readText).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await render(<TextScreen />);
  expect(screen.getByText('Reading the text…')).toBeTruthy();
  await act(async () => finish(LINES));
  expect(screen.queryByText('Reading the text…')).toBeNull();
});

test('a barcode explains what it cannot hold, and blocks the button', async () => {
  await render(<TextScreen />);
  await type('ștrudel');
  await choose('Code 128');
  expect(screen.getByText("A barcode can't hold: ș. Use a QR code instead.")).toBeTruthy();
  expect(canMake()).toBe(false);
  await choose('QR code');
  expect(canMake()).toBe(true);
});

test('EAN-13 gives the full number to the code', async () => {
  await render(<TextScreen />);
  await choose('EAN-13');
  await type('594123456789');
  await press('Make the code');
  expect(openCode).toHaveBeenCalledWith({ text: '5941234567899', kind: 'ean13', fromText: true });
});

test('a long text is warned about, not blocked', async () => {
  await render(<TextScreen />);
  await type('x'.repeat(301));
  expect(screen.getByText(/^Long text makes a code/)).toBeTruthy();
  expect(canMake()).toBe(true);
});

test('a bare address opens when scanned, unless switched off', async () => {
  await render(<TextScreen />);
  await type('dotdesignmedia.ro');
  const option = () => screen.getByRole('switch', { name: 'Open the link when scanned' });
  expect(option().props.on).toBe(true);
  await press('Make the code');
  expect(openCode).toHaveBeenLastCalledWith(
    expect.objectContaining({ text: 'https://dotdesignmedia.ro' })
  );
  await comeBack();
  await fireEvent(option(), 'valueChange', false);
  await press('Make the code');
  expect(openCode).toHaveBeenLastCalledWith(expect.objectContaining({ text: 'dotdesignmedia.ro' }));
});

test('a phone number stays a number unless switched on', async () => {
  await render(<TextScreen />);
  await type('0245 123 456');
  await press('Make the code');
  expect(openCode).toHaveBeenLastCalledWith(expect.objectContaining({ text: '0245 123 456' }));
  await comeBack();
  await fireEvent(
    screen.getByRole('switch', { name: 'Call the number when scanned' }),
    'valueChange',
    true
  );
  await press('Make the code');
  expect(openCode).toHaveBeenLastCalledWith(expect.objectContaining({ text: 'tel:0245123456' }));
});

test('barcodes get no switch', async () => {
  await render(<TextScreen />);
  await type('dotdesignmedia.ro');
  await choose('Code 128');
  expect(screen.queryByRole('switch')).toBeNull();
});

test('the photo is deleted when the screen closes', async () => {
  mockDraft = { text: '', kind: 'qr', photo };
  const { unmount } = await render(<TextScreen />);
  expect(discard).not.toHaveBeenCalled();
  await unmount();
  expect(discard).toHaveBeenCalledWith('file:///a.jpg');
});

test('starts from text it is given', async () => {
  mockDraft = { text: 'RAFT-1', kind: 'code128' };
  await render(<TextScreen />);
  expect(box().props.value).toBe('RAFT-1');
  expect(screen.getByRole('radio', { name: 'Code 128' }).props.accessibilityState.checked).toBe(
    true
  );
});

test('a missing draft goes back to the camera', async () => {
  mockDraft = null;
  await render(<TextScreen />);
  expect(screen.getByText('redirected')).toBeTruthy();
});

test('two quick taps make one code', async () => {
  await render(<TextScreen />);
  await type('Salut');
  await press('Make the code');
  await press('Make the code');
  expect(openCode).toHaveBeenCalledTimes(1);
});

describe('closing', () => {
  let ask: jest.SpyInstance;
  beforeEach(() => {
    ask = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  test('asks before throwing text away', async () => {
    await render(<TextScreen />);
    await type('Salut');
    await press('Close');
    expect(router.back).not.toHaveBeenCalled();
    expect(ask.mock.calls[0][0]).toBe('Discard this text?');
    const buttons = ask.mock.calls[0][2];
    expect(buttons.map(({ text }: { text: string }) => text)).toEqual(['Cancel', 'Discard']);
    await act(async () => buttons[1].onPress());
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  test('Android back asks too', async () => {
    let pressBack: () => boolean = () => false;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      pressBack = handler as () => boolean;
      return { remove: () => {} };
    });
    await render(<TextScreen />);
    await type('Salut');
    let handled = false;
    await act(async () => {
      handled = pressBack();
    });
    expect(handled).toBe(true);
    expect(ask).toHaveBeenCalled();
  });

  test('does not ask when there is nothing to lose', async () => {
    mockDraft = { text: 'RAFT-1', kind: 'code128' };
    await render(<TextScreen />);
    await press('Close');
    expect(ask).not.toHaveBeenCalled();
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
