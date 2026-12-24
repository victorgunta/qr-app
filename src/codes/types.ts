import type { BarcodeType } from 'expo-camera';

import { t } from '../strings';

export type CodeType = BarcodeType;

/** `number` is ML Kit's own value: Expo reports it for photos, and the name for the live camera. */
const types: Record<CodeType, { number: number; name: () => string; striped: boolean }> = {
  qr: { number: 256, name: () => t('qrCode'), striped: false },
  ean13: { number: 32, name: () => 'EAN-13', striped: true },
  ean8: { number: 64, name: () => 'EAN-8', striped: true },
  upc_a: { number: 512, name: () => 'UPC-A', striped: true },
  upc_e: { number: 1024, name: () => 'UPC-E', striped: true },
  code128: { number: 1, name: () => 'Code 128', striped: true },
  code39: { number: 2, name: () => 'Code 39', striped: true },
  code93: { number: 4, name: () => 'Code 93', striped: true },
  itf14: { number: 128, name: () => 'ITF', striped: true },
  codabar: { number: 8, name: () => 'Codabar', striped: true },
  datamatrix: { number: 16, name: () => 'Data Matrix', striped: false },
  pdf417: { number: 2048, name: () => 'PDF417', striped: false },
  aztec: { number: 4096, name: () => 'Aztec', striped: false },
};

/** Every type the app reads. */
export const codeTypes = Object.keys(types) as CodeType[];

export function readType(value: string | number): CodeType | null {
  return codeTypes.find((type) => type === value || types[type].number === value) ?? null;
}

export function typeName(type: CodeType): string {
  return types[type].name();
}

/** Striped barcodes can't correct a bad read, unlike QR codes and the other square ones. */
export function isStriped(type: CodeType): boolean {
  return types[type].striped;
}
