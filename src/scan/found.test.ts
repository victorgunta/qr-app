import { dismiss, fromPhoto, grow, isInView, nothingFound, seen } from './found';

const A = { text: 'A', type: 'qr' as const, corners: [{ x: 1, y: 1 }] };
const B = { text: 'B', type: 'qr' as const, corners: [{ x: 9, y: 9 }] };

test('two codes in view do not flicker', () => {
  let s = seen(nothingFound, A, 0);
  for (let now = 100; now <= 2000; now += 100) s = seen(s, now % 200 ? B : A, now);
  expect(s.current?.text).toBe('A');
});
test('another code takes over after 800 ms', () => {
  const s = seen(nothingFound, A, 0);
  expect(seen(s, B, 799).current?.text).toBe('A');
  expect(seen(s, B, 800).current?.text).toBe('B');
});
test('the outline follows the code', () => {
  const moved = { text: 'A', type: 'qr' as const, corners: [{ x: 2, y: 2 }] };
  expect(seen(seen(nothingFound, A, 0), moved, 50).current?.corners).toEqual([{ x: 2, y: 2 }]);
});
test('a code is in view for 800 ms after it was last seen', () => {
  const s = seen(nothingFound, A, 0);
  expect([isInView(s, 799), isInView(s, 800), isInView(nothingFound, 0)]).toEqual([
    true,
    false,
    false,
  ]);
});
test('a closed code stays closed while still in view', () => {
  let s = dismiss(seen(nothingFound, A, 0), 100);
  s = seen(s, A, 1500);
  s = seen(s, A, 3000);
  expect(s.current).toBeNull();
  expect(seen(s, A, 5000).current?.text).toBe('A');
});
test('a different code shows after closing one', () =>
  expect(seen(dismiss(seen(nothingFound, A, 0), 1), B, 2).current?.text).toBe('B'));
test('an empty code is ignored', () =>
  expect(seen(nothingFound, { text: '', type: 'qr', corners: [] }, 0)).toEqual(nothingFound));
test('a code from a photo is not replaced at once by the live camera', () => {
  const s = fromPhoto('A', 'qr', 0);
  expect(seen(s, B, 3999).current?.text).toBe('A');
  expect(seen(s, B, 4800).current?.text).toBe('B');
});

test('the outline is drawn outside the code', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
  expect(grow(square, Math.hypot(2, 2)).map(({ x, y }) => [Math.round(x), Math.round(y)])).toEqual([
    [-2, -2],
    [12, -2],
    [12, 12],
    [-2, 12],
  ]);
});

const EAN = { text: '5941234567899', type: 'ean13' as const, corners: [] };
const MISREAD = { text: '5941234561899', type: 'ean13' as const, corners: [] };

test('a striped barcode needs two matching reads', () => {
  const once = seen(nothingFound, EAN, 0);
  expect(once.current).toBeNull();
  expect(seen(once, EAN, 100).current).toMatchObject({ text: EAN.text, type: 'ean13' });
});
test('a misread between two good reads is never shown', () => {
  let s = seen(seen(nothingFound, EAN, 0), MISREAD, 50);
  s = seen(s, EAN, 100);
  expect(s.current).toBeNull();
  expect(seen(s, EAN, 150).current?.text).toBe(EAN.text);
});
test('two reads too far apart do not count as matching', () =>
  expect(seen(seen(nothingFound, EAN, 0), EAN, 800).current).toBeNull());
test('a misread does not replace the barcode being shown', () => {
  let s = seen(seen(nothingFound, EAN, 0), EAN, 100);
  s = seen(seen(s, MISREAD, 200), MISREAD, 300);
  expect(s.current?.text).toBe(EAN.text);
});
test('one more read is enough to follow a barcode already shown', () => {
  const s = seen(seen(nothingFound, EAN, 0), EAN, 100);
  expect(seen(s, EAN, 5000).current?.seenAt).toBe(5000);
});
test('a closed barcode stays closed while still in view', () => {
  let s = dismiss(seen(seen(nothingFound, EAN, 0), EAN, 100), 200);
  for (let now = 300; now <= 5000; now += 100) s = seen(s, EAN, now);
  expect(s.current).toBeNull();
});
test('the same number as a QR code and as a barcode stays put while in view', () => {
  const s = seen(seen(nothingFound, EAN, 0), EAN, 100);
  expect(seen(s, { ...EAN, type: 'qr' }, 200).current?.type).toBe('ean13');
});
