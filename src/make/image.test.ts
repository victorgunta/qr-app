import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from '@zxing/library';
import { PNG } from 'pngjs';

import { encode, type Kind } from './encode';
import { codeImage } from './image';

/** Reads the finished file the way another phone would: from its picture alone. */
function readBack(kind: Kind, text: string) {
  const { data, width, height } = PNG.sync.read(Buffer.from(codeImage(encode(kind, text)!).png));
  const grey = new Uint8ClampedArray(width * height).map((_, i) => data[i * 4]);
  const reader = new MultiFormatReader();
  reader.setHints(
    new Map<DecodeHintType, unknown>([
      [DecodeHintType.TRY_HARDER, true],
      [
        DecodeHintType.POSSIBLE_FORMATS,
        [BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128, BarcodeFormat.EAN_13],
      ],
    ])
  );
  const source = new RGBLuminanceSource(grey, width, height);
  const result = reader.decode(new BinaryBitmap(new HybridBinarizer(source)));
  return {
    text: result.getText(),
    format: BarcodeFormat[result.getBarcodeFormat()],
    width,
    height,
    grey,
  };
}

test.each([
  'Str. Florilor 12, Pucioasa\n0245 123 456',
  'Brutăria „Țăruș” din Pucioasa, Dâmbovița, își deschide ușa',
  'https://dotdesignmedia.ro/?a=1&b=ș',
  '🙂 emoji',
  '日本語',
  '0',
  '  '.concat('x'.repeat(300)),
])('QR reads back: %s', (text) => {
  const back = readBack('qr', text);
  expect(back).toMatchObject({ text: text.trim(), format: 'QR_CODE' });
  expect(back.width).toBe(back.height);
});
test.each([
  'RAFT-A12-0042',
  'abc XYZ 0123456789',
  '~!@#$%^&*()_+{}|:"<>?',
  '12345678',
  'x'.repeat(80),
])('Code 128 reads back: %s', (text) =>
  expect(readBack('code128', text)).toMatchObject({ text, format: 'CODE_128' })
);
test('EAN-13 reads back, with its check digit', () =>
  expect(readBack('ean13', '594123456789')).toMatchObject({
    text: '5941234567899',
    format: 'EAN_13',
  }));
test('EAN-13 starting with 0 is the same barcode as UPC-A', () =>
  expect(readBack('ean13', '0012345678905')).toMatchObject({
    text: '012345678905',
    format: 'UPC_A',
  }));
test.each([
  ['qr', 'a'],
  ['qr', 'x'.repeat(2331)],
  ['code128', 'x'.repeat(80)],
  ['ean13', '594123456789'],
] as [Kind, string][])('%s has a clear white margin and a sensible size', (kind, text) => {
  const { data, width, height } = PNG.sync.read(Buffer.from(codeImage(encode(kind, text)!).png));
  const dark = (x: number, y: number) => data[(y * width + x) * 4] === 0;
  const columns = [...Array(width).keys()].filter((x) => dark(x, Math.floor(height / 3)));
  const modules = encode(kind, text)!.modules[0].length;
  const module = Math.floor(width / (modules + (kind === 'qr' ? 8 : 22)));
  expect(module).toBeGreaterThanOrEqual(2);
  if (kind !== 'qr') expect(columns[0]).toBe(11 * module);
  for (let x = 0; x < width; x++) {
    expect(dark(x, 0)).toBe(false);
    expect(dark(x, height - 1)).toBe(false);
  }
  expect(width).toBeGreaterThan(700);
  expect(width).toBeLessThan(2200);
});
