import { File, Paths } from 'expo-file-system';
import { Asset } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { PermissionsAndroid, Platform } from 'react-native';

import type { Kind } from './encode';

const names: Record<Kind, string> = { qr: 'qr-code', code128: 'code-128', ean13: 'ean-13' };

/** Puts the picture in the app's temporary storage and returns its address. */
export function writeImage(kind: Kind, text: string, png: Uint8Array): string {
  let hash = 0;
  for (const letter of text) hash = (Math.imul(hash, 31) + letter.codePointAt(0)!) >>> 0;
  const file = new File(Paths.cache, `${names[kind]}-${hash.toString(36)}.png`);
  file.create({ overwrite: true });
  file.writeSync(png);
  return file.uri;
}

/** True only when the picture is really in the gallery. */
export async function saveToGallery(uri: string): Promise<boolean> {
  try {
    // Android 11 and newer let an app add its own pictures without asking.
    if (Number(Platform.Version) < 30) {
      const answer = await PermissionsAndroid.request('android.permission.WRITE_EXTERNAL_STORAGE');
      if (answer !== 'granted') return false;
    }
    await Asset.create(uri);
    return true;
  } catch {
    return false;
  }
}

export async function shareImage(uri: string): Promise<boolean> {
  try {
    await Sharing.shareAsync(uri, { mimeType: 'image/png' });
    return true;
  } catch {
    return false;
  }
}

/** Removes a photo once its text has been used. */
export function discard(uri: string): void {
  try {
    new File(uri).delete();
  } catch {
    // Already gone, or not ours to delete.
  }
}
