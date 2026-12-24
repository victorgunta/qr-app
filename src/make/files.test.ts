import { Asset } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { PermissionsAndroid, Platform } from 'react-native';

import { saveToGallery, shareImage, writeImage } from './files';

const mockFiles = new Map<string, unknown>();
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    constructor(folder: string, name: string) {
      this.uri = `${folder}/${name}`;
    }
    create(options: { overwrite: boolean }) {
      if (mockFiles.has(this.uri) && !options.overwrite) throw new Error('exists');
      mockFiles.set(this.uri, null);
    }
    writeSync(bytes: Uint8Array) {
      if (!mockFiles.has(this.uri)) throw new Error('missing');
      mockFiles.set(this.uri, bytes);
    }
  },
}));
jest.mock('expo-media-library', () => ({ Asset: { create: jest.fn(async () => ({})) } }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));

const android = (version: number) =>
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version);
const ask = jest.spyOn(PermissionsAndroid, 'request');
beforeEach(() => jest.clearAllMocks());

test('each text gets its own file, and the same text the same file', () => {
  const bytes = new Uint8Array([1]);
  const a = writeImage('ean13', 'a', bytes);
  expect(a).toMatch(/^file:\/\/\/cache\/ean-13-[0-9a-z]+\.png$/);
  expect(mockFiles.get(a)).toBe(bytes);
  expect(writeImage('ean13', 'a', bytes)).toBe(a);
  expect(writeImage('ean13', 'b', bytes)).not.toBe(a);
});
test('Android 11 and newer save without asking', async () => {
  android(30);
  await expect(saveToGallery('file:///a.png')).resolves.toBe(true);
  expect(ask).not.toHaveBeenCalled();
  expect(Asset.create).toHaveBeenCalledWith('file:///a.png');
});
test('Android 10 asks first', async () => {
  android(29);
  ask.mockResolvedValue('granted');
  await expect(saveToGallery('file:///a.png')).resolves.toBe(true);
  expect(ask).toHaveBeenCalledWith('android.permission.WRITE_EXTERNAL_STORAGE');
});
test('a refusal saves nothing and says so', async () => {
  android(29);
  ask.mockResolvedValue('denied');
  await expect(saveToGallery('file:///a.png')).resolves.toBe(false);
  expect(Asset.create).not.toHaveBeenCalled();
});
test('a failed save says so', async () => {
  android(34);
  jest.mocked(Asset.create).mockRejectedValueOnce(new Error('full'));
  await expect(saveToGallery('file:///a.png')).resolves.toBe(false);
});
test('shares as a picture', async () => {
  await expect(shareImage('file:///a.png')).resolves.toBe(true);
  expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///a.png', { mimeType: 'image/png' });
  jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error('busy'));
  await expect(shareImage('file:///a.png')).resolves.toBe(false);
});
