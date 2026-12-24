import { suggest } from './suggest';

test.each([
  ['dotdesignmedia.ro', 'https://dotdesignmedia.ro'],
  ['www.example.com/meniu?x=1', 'https://www.example.com/meniu?x=1'],
  ['Example.COM', 'https://Example.COM'],
])('%s can open as a link', (text, encoded) =>
  expect(suggest(text)).toEqual({ label: 'opensLink', encoded, on: true })
);
test.each(['Str.Libertatii', 'Dr.Popescu', 'ion.popescu', '3.buc'])(
  '%s may be a link, but only if asked',
  (text) => expect(suggest(text)).toMatchObject({ label: 'opensLink', on: false })
);
test('an email', () =>
  expect(suggest('contact@example.com')).toEqual({
    label: 'writesEmail',
    encoded: 'mailto:contact@example.com',
    on: true,
  }));
test.each([
  ['0245 123 456', 'tel:0245123456'],
  ['+40 (245) 123-456', 'tel:+40245123456'],
])('%s can be called, but only if asked', (text, encoded) =>
  expect(suggest(text)).toEqual({ label: 'callsNumber', encoded, on: false })
);
test.each([
  '',
  'https://example.com',
  'Str. Florilor 12',
  'a.b',
  'Program: L-V 9-17',
  '12.50',
  '24.12.2026',
  '0245 123 456\n0245 654 321',
  '12345',
  '5941234567899123',
  'factura.pdf',
  'mailto:a@b.ro',
])('%s is left as it is', (text) => expect(suggest(text)).toBeNull());
