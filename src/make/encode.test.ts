import { check, encode, type Kind } from './encode';

const problem = (kind: Kind, text: string) => check(kind, text).problem;
const warning = (kind: Kind, text: string) => check(kind, text).warning;

test('nothing typed yet is not an error, but makes no code', () => {
  expect(check('qr', ' \n')).toEqual({ text: '', problem: null, warning: null });
  expect(encode('qr', ' \n')).toBeNull();
});
test('space around the text is dropped, lines inside stay', () =>
  expect(check('qr', '\n Str. Florilor 12\n0245 \n').text).toBe('Str. Florilor 12\n0245'));

test('QR warns over 300 characters', () => {
  expect(warning('qr', 'x'.repeat(300))).toBeNull();
  expect(warning('qr', 'x'.repeat(301))).toEqual({ key: 'dense' });
});
test('QR holds 2,331 bytes and says how much to cut', () => {
  expect(encode('qr', 'x'.repeat(2331))?.modules).toHaveLength(177);
  expect(problem('qr', 'x'.repeat(2341))).toEqual({ key: 'tooLong', value: '10' });
  expect(problem('qr', 'ă'.repeat(1170))).toEqual({ key: 'tooLong', value: '5' });
  expect(encode('qr', 'x'.repeat(2332))).toBeNull();
});

test('Code 128 takes letters, digits and symbols', () => {
  expect(check('code128', 'RAFT-A12/0042 #x~')).toMatchObject({ problem: null, warning: null });
  expect(encode('code128', 'RAFT-A12')?.modules).toHaveLength(1);
});
test('Code 128 names what it cannot hold', () => {
  expect(problem('code128', 'ștrudel')).toEqual({ key: 'letters', value: 'ș' });
  expect(problem('code128', 'țăruș țăruș')).toEqual({ key: 'letters', value: 'ț ă ș' });
  expect(problem('code128', 'a🙂')).toEqual({ key: 'letters', value: '🙂' });
});
test('Code 128 holds one line', () =>
  expect(problem('code128', 'a\nb')).toEqual({ key: 'oneLine' }));
test('Code 128 warns over 25 and stops over 80', () => {
  expect(warning('code128', 'x'.repeat(25))).toBeNull();
  expect(warning('code128', 'x'.repeat(26))).toEqual({ key: 'wide' });
  expect(problem('code128', 'x'.repeat(83))).toEqual({ key: 'tooLong', value: '3' });
});

test('EAN-13 adds the check digit', () =>
  expect(check('ean13', '594123456789')).toEqual({
    text: '5941234567899',
    problem: null,
    warning: null,
  }));
test('EAN-13 ignores spaces and hyphens', () =>
  expect(check('ean13', '5 941234-567899').text).toBe('5941234567899'));
test('EAN-13 names the right last digit', () =>
  expect(problem('ean13', '5941234567890')).toEqual({ key: 'checkDigit', value: '9' }));
test.each(['123', '59412345678990', 'ABC123456789', '5941234567 ș'])('EAN-13 refuses %s', (text) =>
  expect(problem('ean13', text)).toEqual({ key: 'digits' })
);
test('EAN-13 is 95 stripes wide', () =>
  expect(encode('ean13', '594123456789')?.modules[0]).toHaveLength(95));
