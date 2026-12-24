import { hasLine, inReadingOrder, toggleLine } from './lines';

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
