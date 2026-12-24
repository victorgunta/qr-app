import type { BarcodeScanningResult } from 'expo-camera';

import { decodedText, nearestToCentre } from './read';

const result = (part: Partial<BarcodeScanningResult>): BarcodeScanningResult => ({
  type: 'qr',
  data: '',
  cornerPoints: [],
  bounds: { origin: { x: 0, y: 0 }, size: { width: 0, height: 0 } },
  ...part,
});
const at = (x: number, y: number) =>
  result({
    data: `${x},${y}`,
    cornerPoints: [
      { x: x - 5, y: y - 5 },
      { x: x + 5, y: y - 5 },
      { x: x + 5, y: y + 5 },
      { x: x - 5, y: y + 5 },
    ],
  });

test('wifi code keeps its full text', () =>
  expect(decodedText(result({ data: 'Casa', raw: 'WIFI:T:WPA;S:Casa;P:x;;' }))).toBe(
    'WIFI:T:WPA;S:Casa;P:x;;'
  ));
test('falls back to data', () =>
  expect(decodedText(result({ data: 'abc', raw: undefined }))).toBe('abc'));
test('Expo turns a missing raw into "null"', () =>
  expect(decodedText(result({ data: 'abc', raw: 'null' }))).toBe('abc'));
test('nearest code in an image', () =>
  expect(nearestToCentre([at(10, 10), at(480, 510)], 1000, 1000)).toEqual(at(480, 510)));
test('a code without corners still counts', () =>
  expect(nearestToCentre([result({ data: 'a' })], 10, 10)?.data).toBe('a'));
test('no codes', () => expect(nearestToCentre([], 10, 10)).toBeNull());
