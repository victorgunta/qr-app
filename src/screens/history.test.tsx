import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import HistoryScreen from '../app/history';
import { history } from '../history/db';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../history/db', () => ({
  history: require('../history/store').createHistory(require('../testing/memoryDb').memoryDb()),
}));

const rows = () => screen.getAllByTestId('label').map((row) => row.props.children);
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  history.list().forEach(({ id }) => history.setKept(id, false));
  history.clear();
});

test('history lists newest first and opens one', async () => {
  const older = history.save('https://example.com/meniu', 'qr', 1);
  history.save('WIFI:T:WPA;S:Casa;P:x;;', 'qr', 2);
  await render(<HistoryScreen />);
  expect(rows()).toEqual(['Casa', 'example.com/meniu']);
  await press(/^example\.com\/meniu/);
  expect(router.push).toHaveBeenCalledWith(`/result/${older.id}`);
});

test('clearing asks first', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  history.setKept(history.save('kept one', 'qr', 1).id, true);
  history.save('other', 'qr', 2);
  await render(<HistoryScreen />);
  await press('Clear history');
  expect(alert.mock.calls[0][0]).toBe('Clear history');
  expect(alert.mock.calls[0][1]).toBe("Clear every scan you haven't kept?");
  const buttons = alert.mock.calls[0][2]!;
  expect(buttons.map((button) => button.text)).toEqual(['Cancel', 'Clear']);
  await act(async () => buttons[0].onPress?.());
  expect(rows()).toEqual(['other', 'kept one']);
  await act(async () => buttons[1].onPress?.());
  expect(rows()).toEqual(['kept one']);
  expect(screen.queryByText('Clear history')).toBeNull();
});

test('kept scans are marked', async () => {
  history.setKept(history.save('kept one', 'qr', 1).id, true);
  await render(<HistoryScreen />);
  expect(screen.getByRole('button', { name: /^kept one, .*, Kept$/ })).toBeTruthy();
});

test('empty history', async () => {
  await render(<HistoryScreen />);
  expect(screen.getByText('Codes you scan appear here.')).toBeTruthy();
  expect(screen.queryByText('Clear history')).toBeNull();
});

test('dates avoid options that Android may not support', async () => {
  const format = jest.spyOn(Date.prototype, 'toLocaleString');
  history.save('a', 'qr', 1);
  await render(<HistoryScreen />);
  expect(format).toHaveBeenCalled();
  for (const [, options] of format.mock.calls) {
    expect(options).not.toHaveProperty('dateStyle');
    expect(options).not.toHaveProperty('timeStyle');
  }
});

test('each scan names its type', async () => {
  history.save('5941234567899', 'ean13', 1);
  history.save('a', 'qr', 2);
  await render(<HistoryScreen />);
  expect(screen.getByRole('button', { name: /^5941234567899, EAN-13, / })).toBeTruthy();
  expect(screen.getByRole('button', { name: /^a, QR code, / })).toBeTruthy();
});
