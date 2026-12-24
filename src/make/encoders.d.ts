declare module 'qrcode/lib/core/qrcode' {
  export function create(
    segments: { data: Uint8Array; mode: 'byte' }[],
    options: { errorCorrectionLevel: 'M' }
  ): { modules: { size: number; get(row: number, column: number): number } };
}
declare module 'jsbarcode' {
  type Result = { encodings?: { data: string }[] };
  export default function JsBarcode(
    target: Result,
    text: string,
    options: { format: 'CODE128' | 'EAN13'; flat: true }
  ): void;
}
