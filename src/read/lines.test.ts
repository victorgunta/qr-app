import { hasLine, inReadingOrder, toggleLine, touchAreas } from './lines';

const frame = (x: number, y: number) => ({ x, y, width: 10, height: 10 });

test('tapping a line adds it on its own row', () => {
  const one = toggleLine('', 'Str. Florilor 12');
  expect(one).toBe('Str. Florilor 12');
  expect(toggleLine(one, '0245 123 456')).toBe('Str. Florilor 12\n0245 123 456');
});
test('tapping it again takes out only that row', () =>
  expect(toggleLine('a\nb\nc', 'b')).toBe('a\nc'));
test('edits made by hand survive tapping another line', () =>
  expect(toggleLine('Str. Florilor 14, parter', '0245 123 456')).toBe(
    'Str. Florilor 14, parter\n0245 123 456'
  ));
test('a line changed by hand no longer counts as picked', () => {
  expect(hasLine('Str. Florilor 12', 'Str. Florilor 12')).toBe(true);
  expect(hasLine('Str. Florilor 14', 'Str. Florilor 12')).toBe(false);
  expect(hasLine('Str. Florilor 12, etaj 2', 'Str. Florilor 12')).toBe(false);
});
test('empty rows at the end do not pile up', () => expect(toggleLine('a\n\n', 'b')).toBe('a\nb'));
test('blocks run from top to bottom, and a block keeps its own lines together', () =>
  expect(
    inReadingOrder([
      { frame: frame(0, 50), lines: [{ text: ' d ', frame: frame(0, 50) }] },
      {
        frame: frame(0, 5),
        lines: [
          { text: 'a', frame: frame(0, 5) },
          { text: 'c', frame: frame(0, 90) },
          { text: '  ', frame: frame(0, 95) },
        ],
      },
    ]).map(({ text }) => text)
  ).toEqual(['a', 'c', 'd']));

const stack = (spacing: number, height: number) =>
  [0, 1, 2, 3].map((i) => ({
    text: String(i),
    frame: { x: 40, y: 100 + i * spacing, width: 200, height },
  }));
/** Which lines would take a tap at the middle of line i. */
const tapped = (lines: ReturnType<typeof stack>, i: number) => {
  const areas = touchAreas(lines, 1, 390);
  const y = lines[i].frame.y + lines[i].frame.height / 2;
  return areas.flatMap((area, j) => (y >= area.top && y < area.top + area.height ? [j] : []));
};
test.each([
  [40, 24],
  [20, 14],
  [15, 11],
  [8.6, 6],
])('with lines %f apart, a tap picks the line under the finger', (spacing, height) => {
  const lines = stack(spacing, height);
  expect(lines.map((_, i) => tapped(lines, i))).toEqual([[0], [1], [2], [3]]);
});
test('a line on its own is a finger tall', () => {
  const [area] = touchAreas([stack(0, 10)[0]], 1, 390);
  expect(area.height).toBe(48);
  expect(area.top + area.height / 2).toBe(105);
});
test('columns side by side do not shrink each other', () => {
  const [left] = stack(0, 10);
  const right = { text: 'r', frame: { ...left.frame, x: 260, y: 104, width: 100 } };
  expect(touchAreas([left, right], 1, 390).map(({ height }) => height)).toEqual([48, 48]);
});
