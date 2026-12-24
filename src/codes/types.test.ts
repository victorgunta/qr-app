import { codeTypes, isStriped, readType, typeName } from './types';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));

test('the live camera gives names', () => expect(readType('ean13')).toBe('ean13'));
test.each([
  [1, 'code128'],
  [2, 'code39'],
  [4, 'code93'],
  [8, 'codabar'],
  [16, 'datamatrix'],
  [32, 'ean13'],
  [64, 'ean8'],
  [128, 'itf14'],
  [256, 'qr'],
  [512, 'upc_a'],
  [1024, 'upc_e'],
  [2048, 'pdf417'],
  [4096, 'aztec'],
])('photos give ML Kit numbers: %i is %s', (number, type) => expect(readType(number)).toBe(type));
test.each(['unknown', '', -1, 0])('%s has no type', (value) => expect(readType(value)).toBeNull());
test('names people recognise', () =>
  expect(codeTypes.map(typeName)).toEqual([
    'QR code',
    'EAN-13',
    'EAN-8',
    'UPC-A',
    'UPC-E',
    'Code 128',
    'Code 39',
    'Code 93',
    'ITF',
    'Codabar',
    'Data Matrix',
    'PDF417',
    'Aztec',
  ]));
test('only codes that correct their own errors count as not striped', () =>
  expect(codeTypes.filter((type) => !isStriped(type))).toEqual([
    'qr',
    'datamatrix',
    'pdf417',
    'aztec',
  ]));
