import { dismiss, fromPhoto, grow, isInView, nothingFound, seen } from './found';

const A = { text: 'A', corners: [{ x: 1, y: 1 }] };
const B = { text: 'B', corners: [{ x: 9, y: 9 }] };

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
  const moved = { text: 'A', corners: [{ x: 2, y: 2 }] };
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
  expect(seen(nothingFound, { text: '', corners: [] }, 0)).toEqual(nothingFound));
test('a code from a photo is not replaced at once by the live camera', () => {
  const s = fromPhoto('A', 0);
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
