import { recognizeText } from 'rn-mlkit-ocr';

import { readText } from './readText';

jest.mock('rn-mlkit-ocr', () => ({ recognizeText: jest.fn() }));

test('gives the lines with their places in the photo', async () => {
  const line = { text: 'Brutăria', frame: { x: 1, y: 2, width: 3, height: 4 }, elements: [] };
  jest
    .mocked(recognizeText)
    .mockResolvedValue({ text: '', blocks: [{ text: '', frame: line.frame, lines: [line] }] });
  await expect(readText('file:///a.jpg')).resolves.toEqual([
    { text: 'Brutăria', frame: line.frame },
  ]);
  expect(recognizeText).toHaveBeenCalledWith('file:///a.jpg', 'latin');
});
