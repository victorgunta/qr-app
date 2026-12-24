import { translate } from './strings';

test('Romanian phone gets Romanian', () => expect(translate('copy', 'ro')).toBe('Copiază'));
test('any other language gets English', () => expect(translate('copy', 'de')).toBe('Copy'));
test('unknown language gets English', () => expect(translate('copy', null)).toBe('Copy'));
test('credit is identical in both', () =>
  expect([translate('credit', 'ro'), translate('credit', 'en')]).toEqual(
    Array(2).fill('crafted by dotdesignmedia.ro')
  ));
