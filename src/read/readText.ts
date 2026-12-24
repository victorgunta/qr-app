import { recognizeText } from 'rn-mlkit-ocr';

import { inReadingOrder, type Line } from './lines';

/** Reads the lines of text in a photo, on the phone. The only file that knows which library does it. */
export async function readText(photo: string): Promise<Line[]> {
  const { blocks } = await recognizeText(photo, 'latin');
  return inReadingOrder(blocks);
}
