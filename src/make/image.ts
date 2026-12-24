import { zlibSync } from 'fflate';

import type { Encoded } from './encode';
import { FONT, FONT_HEIGHT } from './font';

/** One byte per dot: 1 is black. */
type Picture = { width: number; height: number; dots: Uint8Array };

const TARGET = 1080;
const QR_MARGIN = 4;
const BAR_MARGIN = 11;

/** The finished code as a PNG file, black on white with the margin scanners need. */
export function codeImage(code: Encoded): { png: Uint8Array; width: number; height: number } {
  const picture = code.kind === 'qr' ? drawQr(code.modules) : drawBars(code);
  return { png: toPng(picture), width: picture.width, height: picture.height };
}

function blank(width: number, height: number): Picture {
  return { width, height, dots: new Uint8Array(width * height) };
}

function fill({ width, dots }: Picture, x: number, y: number, w: number, h: number) {
  for (let row = y; row < y + h; row++) dots.fill(1, row * width + x, row * width + x + w);
}

function drawQr(modules: string[]): Picture {
  const across = modules.length + QR_MARGIN * 2;
  const size = Math.max(4, Math.floor(TARGET / across));
  const picture = blank(across * size, across * size);
  modules.forEach((row, y) =>
    [...row].forEach((dark, x) => {
      if (dark === '1') fill(picture, (x + QR_MARGIN) * size, (y + QR_MARGIN) * size, size, size);
    })
  );
  return picture;
}

function drawBars({ kind, text, modules: [bars] }: Encoded): Picture {
  const across = bars.length + BAR_MARGIN * 2;
  const size = Math.max(2, Math.floor(TARGET / across));
  const width = across * size;
  const top = 48;
  const tall = Math.round(Math.min(420, Math.max(280, width * 0.36)));
  const caption = kind === 'ean13' ? `${text[0]}  ${text.slice(1, 7)}  ${text.slice(7)}` : text;
  const lines = wrap(caption, width - 48);
  const picture = blank(width, top + tall + 20 + lines.length * FONT_HEIGHT + 32);
  [...bars].forEach((dark, x) => {
    if (dark === '1') fill(picture, (x + BAR_MARGIN) * size, top, size, tall);
  });
  lines.forEach((line, i) =>
    write(picture, line, Math.round((width - measure(line)) / 2), top + tall + 20 + i * FONT_HEIGHT)
  );
  return picture;
}

const glyph = (letter: string) => FONT[letter.charCodeAt(0) - 32];
const measure = (text: string) => [...text].reduce((sum, letter) => sum + glyph(letter)[0], 0);

function wrap(text: string, width: number): string[] {
  const lines = [''];
  for (const letter of text) {
    if (measure(lines[lines.length - 1] + letter) > width) lines.push('');
    lines[lines.length - 1] += letter;
  }
  return lines;
}

function write(picture: Picture, text: string, left: number, top: number) {
  let x = left;
  for (const letter of text) {
    const [width, rows] = glyph(letter);
    for (let i = 0; i < width * FONT_HEIGHT; i++) {
      const dark = (parseInt(rows[i >> 2], 16) >> (3 - (i & 3))) & 1;
      if (dark) picture.dots[(top + Math.floor(i / width)) * picture.width + x + (i % width)] = 1;
    }
    x += width;
  }
}

function toPng({ width, height, dots }: Picture): Uint8Array {
  const stride = Math.ceil(width / 8) + 1;
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // In this format 0 is black, so light dots set their bit.
      if (!dots[y * width + x]) rows[y * stride + 1 + (x >> 3)] |= 128 >> (x & 7);
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 1; // One bit per dot, in grey: only black and white.
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlibSync(rows)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const file = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}

function chunk(name: string, data: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) bytes[4 + i] = name.charCodeAt(i);
  bytes.set(data, 8);
  view.setUint32(data.length + 8, checksum(bytes.subarray(4, data.length + 8)));
  return bytes;
}

function checksum(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}
