import { getLocales } from 'expo-localization';

const en = {
  point: 'Point at a code',
  photos: 'Photos',
  lightOn: 'Turn on the light',
  lightOff: 'Turn off the light',
  history: 'History',
  details: 'Tap for details',
  copy: 'Copy',
  copied: 'Copied',
  copyPassword: 'Copy password',
  share: 'Share',
  keep: 'Keep',
  kept: 'Kept',
  openLink: 'Open link',
  call: 'Call',
  write: 'Write',
  checkAddress: 'Check the address before you open it.',
  network: 'Wi-Fi network',
  noPassword: 'This network has no password.',
  qrCode: 'QR code',
  noCode: 'No code in this photo. Try another one.',
  photoFailed: "This photo can't be read. Try another one.",
  cameraTitle: 'Allow the camera to scan codes',
  cameraBody: 'The picture stays on your phone. You can still read codes from your photos.',
  allowCamera: 'Allow camera',
  openSettings: 'Open settings',
  historyEmpty: 'Codes you scan appear here.',
  clearHistory: 'Clear history',
  clearConfirm: "Clear every scan you haven't kept?",
  clear: 'Clear',
  cancel: 'Cancel',
  close: 'Close',
  cantOpen: 'No app on this phone can open this.',
  credit: 'crafted by dotdesignmedia.ro',
};

export type StringKey = keyof typeof en;

const ro: Record<StringKey, string> = {
  point: 'Îndreaptă camera spre un cod',
  photos: 'Poze',
  lightOn: 'Aprinde lanterna',
  lightOff: 'Stinge lanterna',
  history: 'Istoric',
  details: 'Atinge pentru detalii',
  copy: 'Copiază',
  copied: 'Copiat',
  copyPassword: 'Copiază parola',
  share: 'Trimite',
  keep: 'Păstrează',
  kept: 'Păstrat',
  openLink: 'Deschide linkul',
  call: 'Sună',
  write: 'Scrie',
  checkAddress: 'Verifică adresa înainte să o deschizi.',
  network: 'Rețea Wi-Fi',
  noPassword: 'Rețeaua nu are parolă.',
  qrCode: 'Cod QR',
  noCode: 'Nu există niciun cod în această poză. Încearcă alta.',
  photoFailed: 'Poza nu poate fi citită. Încearcă alta.',
  cameraTitle: 'Permite camera pentru a scana coduri',
  cameraBody: 'Imaginea rămâne pe telefon. Poți citi în continuare coduri din poze.',
  allowCamera: 'Permite camera',
  openSettings: 'Deschide setările',
  historyEmpty: 'Codurile scanate apar aici.',
  clearHistory: 'Șterge istoricul',
  clearConfirm: 'Ștergi toate scanările pe care nu le-ai păstrat?',
  clear: 'Șterge',
  cancel: 'Anulează',
  close: 'Închide',
  cantOpen: 'Nicio aplicație de pe telefon nu poate deschide acest cod.',
  credit: 'crafted by dotdesignmedia.ro',
};

export function translate(key: StringKey, language: string | null): string {
  return (language === 'ro' ? ro : en)[key];
}

export function phoneLanguage(): string | null {
  return getLocales()[0]?.languageCode ?? null;
}

export function t(key: StringKey): string {
  return translate(key, phoneLanguage());
}
