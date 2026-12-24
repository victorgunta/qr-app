import JsBarcode from 'jsbarcode';
import { create } from 'qrcode/lib/core/qrcode';

import type { StringKey } from '../strings';

export const kinds = ['qr', 'code128', 'ean13'] as const;
export type Kind = (typeof kinds)[number];

/** A line from the app's text, with the value that goes in its {n}. */
export type Note = { key: StringKey; value?: string };

export type Check = {
  /** The text the code will really hold. */
  text: string;
  /** Stops the code from being made. */
  problem: Note | null;
  /** The code can be made, but may be hard to scan. */
  warning: Note | null;
};

/** Rows of dark (1) and light (0) squares. A barcode has one row. */
export type Encoded = { kind: Kind; text: string; modules: string[] };

const QR_BYTES = 2331;
const QR_COMFORTABLE = 300;
const CODE128_LENGTH = 80;
const CODE128_COMFORTABLE = 25;

const count = (text: string) => [...text].length;

/** Quick enough to run on every key press. */
export function check(kind: Kind, input: string): Check {
  const text = input.trim();
  const fine = { text, problem: null, warning: null };
  if (!text) return fine;
  if (kind === 'qr') return checkQr(fine);
  if (kind === 'code128') return checkCode128(fine);
  return checkEan13(fine);
}

function checkQr(fine: Check): Check {
  const length = count(fine.text);
  const bytes = new TextEncoder().encode(fine.text).length;
  if (bytes > QR_BYTES) {
    const extra = Math.ceil(((bytes - QR_BYTES) * length) / bytes);
    return { ...fine, problem: { key: 'tooLong', value: String(extra) } };
  }
  return length > QR_COMFORTABLE ? { ...fine, warning: { key: 'dense' } } : fine;
}

function checkCode128(fine: Check): Check {
  if (/[\r\n]/.test(fine.text)) return { ...fine, problem: { key: 'oneLine' } };
  const letters = new Set([...fine.text].filter((letter) => !/^[ -~]$/.test(letter)));
  if (letters.size > 0) {
    return { ...fine, problem: { key: 'letters', value: [...letters].slice(0, 5).join(' ') } };
  }
  const extra = fine.text.length - CODE128_LENGTH;
  if (extra > 0) return { ...fine, problem: { key: 'tooLong', value: String(extra) } };
  return fine.text.length > CODE128_COMFORTABLE ? { ...fine, warning: { key: 'wide' } } : fine;
}

function checkEan13(fine: Check): Check {
  const digits = fine.text.replace(/[\s-]/g, '');
  if (!/^\d{12,13}$/.test(digits)) return { ...fine, problem: { key: 'digits' } };
  const body = digits.slice(0, 12);
  const sum = [...body].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  const last = String((10 - (sum % 10)) % 10);
  if (digits.length === 13 && digits[12] !== last) {
    return { ...fine, problem: { key: 'checkDigit', value: last } };
  }
  return { ...fine, text: body + last };
}

export function encode(kind: Kind, input: string): Encoded | null {
  const { text, problem } = check(kind, input);
  if (!text || problem) return null;
  if (kind === 'qr') {
    const data = new TextEncoder().encode(text);
    const { modules } = create([{ data, mode: 'byte' }], { errorCorrectionLevel: 'M' });
    const line = [...Array(modules.size).keys()];
    return {
      kind,
      text,
      modules: line.map((row) => line.map((column) => (modules.get(row, column) ? 1 : 0)).join('')),
    };
  }
  const result: { encodings?: { data: string }[] } = {};
  JsBarcode(result, text, { format: kind === 'ean13' ? 'EAN13' : 'CODE128', flat: true });
  return { kind, text, modules: [result.encodings!.map(({ data }) => data).join('')] };
}
