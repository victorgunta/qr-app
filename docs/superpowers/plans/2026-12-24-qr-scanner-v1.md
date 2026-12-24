# QR Scanner (version 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Android app that finds QR codes with the camera or in a saved image, copies the exact decoded text in one tap, and keeps a history on the phone.

**Architecture:** All decisions live in plain TypeScript modules that run under Jest without a phone: reading a code's type, choosing which code is current, and storing history. Three thin screens (camera, result, history) draw their output. Every accepted scan is saved first, and the result screen loads it by its history id.

**Tech Stack:** Expo SDK 58, React Native 0.88.2, React 19.3.0, TypeScript, expo-router, expo-camera, expo-image-picker, expo-clipboard, expo-sqlite, expo-localization, Jest (jest-expo), React Native Testing Library 14.

**Spec:** https://claude.ai/artifact/HPy9Nht2Z3gDys8GcaRE4F (approved 24 December 2026). Look: direction C, the four `Lift-*` screens at https://claude.ai/artifact/Fm9KFba2bfJaX4rejyha9Y

## Global Constraints

- Android only. App ID `ro.dotdesignmedia.qr`, working name "QR app". Portrait.
- Install packages with `npx expo install` so versions match SDK 58.
- Works offline. No account, ads, analytics or server.
- Never open a link automatically. Only `http` and `https` get Open link.
- Copy and Share always use the exact decoded text, unchanged.
- No shutter or Type button in version 1. The sheet says "Point at a code".
- History: last 200 scans, on the phone only, `android.allowBackup` false.
- Romanian and English, following the phone. Any other language gets English.
- Touch targets at least 48 by 48. Every icon-only button has an `accessibilityLabel`.
- Credit text is exactly `crafted by dotdesignmedia.ro` in both languages and opens `https://dotdesignmedia.ro`.

## Findings that change the build

1. **Use `raw`, not `data`.** On Android, expo-camera 58 puts ML Kit's *display* text in `data` and the encoded text in `raw`. For a Wi-Fi code, copying `data` would lose most of it.
2. **The live camera reports one code per frame.** Its analyser takes the first code ML Kit returns, so "use the one nearest the centre" can't be done live. **Replacement rule:** the current code stays while it is still being seen, and another replaces it only after 800 ms unseen. The outline shows which code is current. Saved images return every code, so there the nearest-to-centre rule still applies.

## Review Focus

1. A Wi-Fi code: Copy gives the full `WIFI:…` text, not the network name. (Task 4)
2. A link in capitals, `HTTPS://EXAMPLE.COM/A`, common in printed codes: still treated as a link. (Task 2)
3. A disguised link, `https://google.com@evil.example/x`: the large label shows `evil.example/x`. (Task 2)
4. Two codes in view: the bar doesn't flicker between them. (Task 4)
5. Camera refused for good, then allowed in settings: the camera starts on return, without a restart. (Task 5)

## Files

| File | Responsibility |
| --- | --- |
| `app.json`, `eas.json` | App identity, permissions, build profiles |
| `src/theme.ts` | Colours, fonts, spacing |
| `src/strings.ts` | All text, both languages |
| `src/codes/parse.ts` | Decoded text to link, phone, email, Wi-Fi or plain text |
| `src/scan/found.ts` | Which code is current |
| `src/scan/read.ts` | Expo scan result to exact text; nearest code in an image |
| `src/history/store.ts` | Save, list, keep, trim, clear |
| `src/history/db.ts` | Opens the phone's SQLite database |
| `src/ui/*.tsx` | `CopyButton`, `FoundBar`, `CodeOutline`, `ActionButton`, `Credit`, `Icon` |
| `app/index.tsx`, `app/result/[id].tsx`, `app/history.tsx`, `app/_layout.tsx` | The screens |

---

### Task 1: Project, theme and text

**Files:** Create the project in `/home/claude/qr-app`, plus `src/theme.ts`, `src/strings.ts`. Test: `src/strings.test.ts`.

**Interfaces:**
- Produces: `colors`, `fonts`, `radius` from `src/theme.ts`; `type StringKey`; `translate(key: StringKey, language: string | null): string`; `t(key: StringKey): string`, which uses the phone's first locale.

- [ ] **Step 1: Scaffold.** Blank TypeScript template, SDK 58, keeping `docs/`. Add expo-router and the packages in Tech Stack, `react-native-svg`, `react-native-safe-area-context`, `@expo-google-fonts/brygada-1918` and `@expo-google-fonts/figtree`. Save an export of the spec to `docs/superpowers/specs/2026-12-24-qr-app-design.md`.
- [ ] **Step 2: Configure `app.json`.** Values from Global Constraints, plus the expo-camera plugin with `recordAudioAndroid: false` and `android.blockedPermissions: ["android.permission.RECORD_AUDIO"]`.
- [ ] **Step 3: Write the failing test.**

```ts
test('Romanian phone gets Romanian', () => expect(translate('copy', 'ro')).toBe('Copiază'));
test('any other language gets English', () => expect(translate('copy', 'de')).toBe('Copy'));
test('unknown language gets English', () => expect(translate('copy', null)).toBe('Copy'));
test('credit is identical in both', () =>
  expect([translate('credit', 'ro'), translate('credit', 'en')]).toEqual(Array(2).fill('crafted by dotdesignmedia.ro')));
```

- [ ] **Step 4: Run** `npx jest src/strings.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 5: Implement `src/strings.ts`** with this text. Type the Romanian table as `Record<StringKey, string>` so a missing entry fails `tsc`.

| Key | English | Romanian |
| --- | --- | --- |
| `point` | Point at a code | Îndreaptă camera spre un cod |
| `photos` | Photos | Poze |
| `lightOn` / `lightOff` | Turn on the light / Turn off the light | Aprinde lanterna / Stinge lanterna |
| `history` | History | Istoric |
| `details` | Tap for details | Atinge pentru detalii |
| `copy` / `copied` | Copy / Copied | Copiază / Copiat |
| `copyPassword` | Copy password | Copiază parola |
| `share` | Share | Trimite |
| `keep` / `kept` | Keep / Kept | Păstrează / Păstrat |
| `openLink` / `call` / `write` | Open link / Call / Write | Deschide linkul / Sună / Scrie |
| `checkAddress` | Check the address before you open it. | Verifică adresa înainte să o deschizi. |
| `network` | Wi-Fi network | Rețea Wi-Fi |
| `noPassword` | This network has no password. | Rețeaua nu are parolă. |
| `noCode` | No QR code in this photo. Try another one. | Nu există niciun cod QR în această poză. Încearcă alta. |
| `photoFailed` | This photo can't be read. Try another one. | Poza nu poate fi citită. Încearcă alta. |
| `cameraTitle` | Allow the camera to scan codes | Permite camera pentru a scana coduri |
| `cameraBody` | The picture stays on your phone. You can still read codes from your photos. | Imaginea rămâne pe telefon. Poți citi în continuare coduri din poze. |
| `allowCamera` / `openSettings` | Allow camera / Open settings | Permite camera / Deschide setările |
| `historyEmpty` | Codes you scan appear here. | Codurile scanate apar aici. |
| `clearHistory` | Clear history | Șterge istoricul |
| `clearConfirm` | Clear every scan you haven't kept? | Ștergi toate scanările pe care nu le-ai păstrat? |
| `clear` / `cancel` / `close` | Clear / Cancel / Close | Șterge / Anulează / Închide |
| `cantOpen` | No app on this phone can open this. | Nicio aplicație de pe telefon nu poate deschide acest cod. |
| `credit` | crafted by dotdesignmedia.ro | crafted by dotdesignmedia.ro |

- [ ] **Step 6: Implement `src/theme.ts`.** Pine `#0F2B25`, celadon `#BFE0D1`, mist `#E6F2EC`, muted `#3B564F`, white. Brygada 1918 Medium for decoded text, Figtree Regular, Medium and SemiBold for the interface. Sheet radius 34.
- [ ] **Step 7: Run** `npx jest && npx tsc --noEmit`. Expected: 4 tests pass, no type errors.
- [ ] **Step 8: Commit** "Set up the app, theme and text".

### Task 2: Read what a code contains

**Files:** Create `src/codes/parse.ts`. Test: `src/codes/parse.test.ts`.

**Interfaces:**
- Produces: `parseCode(raw: string): ParsedCode`, where every variant also carries `raw: string` (unchanged) and `label: string` (large text on screen):

```ts
type ParsedCode = { raw: string; label: string } & (
  | { kind: 'link'; url: string }
  | { kind: 'phone'; url: string }
  | { kind: 'email'; url: string }
  | { kind: 'wifi'; password: string | null }
  | { kind: 'text' });
```

- [ ] **Step 1: Write the failing tests.**

```ts
const p = parseCode;
test('link', () => expect(p('https://example.com/meniu')).toMatchObject({ kind: 'link', label: 'example.com/meniu' }));
test('capitals', () => expect(p('HTTPS://EXAMPLE.COM/A')).toMatchObject({ kind: 'link', label: 'example.com/A' }));
test('disguised host', () => expect(p('https://google.com@evil.example/x').label).toBe('evil.example/x'));
test('bare domain root has no slash', () => expect(p('https://example.com/').label).toBe('example.com'));
test.each(['javascript:alert(1)', 'intent://x#Intent;end', 'file:///sdcard/a', 'example.com', 'https://'])(
  '%s is plain text', (s) => expect(p(s)).toMatchObject({ kind: 'text', label: s }));
test('phone', () => expect(p('tel:0245123456')).toMatchObject({ kind: 'phone', label: '0245123456', url: 'tel:0245123456' }));
test('email', () => expect(p('mailto:a@b.ro?subject=x')).toMatchObject({ kind: 'email', label: 'a@b.ro' }));
test('MATMSG email', () => expect(p('MATMSG:TO:a@b.ro;SUB:x;BODY:y;;')).toMatchObject({ kind: 'email', url: 'mailto:a@b.ro' }));
test('wifi with escapes', () => expect(p('WIFI:T:WPA;S:Casa\\;Mea;P:a\\:b\\\\c;;')).toMatchObject({ kind: 'wifi', label: 'Casa;Mea', password: 'a:b\\c' }));
test('wifi in another order', () => expect(p('WIFI:S:Net;P:pw;T:WPA;H:true;;')).toMatchObject({ label: 'Net', password: 'pw' }));
test('open wifi', () => expect(p('WIFI:T:nopass;S:Cafe;;')).toMatchObject({ password: null }));
test('raw is never changed', () => expect(p('  https://example.com\n').raw).toBe('  https://example.com\n'));
```

- [ ] **Step 2: Run** `npx jest src/codes`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `parseCode`.** Trim only for detection. Match schemes without regard to case. Split the address by hand rather than with `URL`, whose behaviour on the phone can differ from Node: the host is what follows the last `@` before the first `/`, `?` or `#`, in lower case. A Wi-Fi code without a network name is plain text.
- [ ] **Step 4: Run** `npx jest src/codes`. Expected: PASS.
- [ ] **Step 5: Commit** "Recognise links, phones, emails and Wi-Fi codes".

### Task 3: History

**Files:** Create `src/history/store.ts`, `src/history/db.ts`. Test: `src/history/store.test.ts`.

**Interfaces:**
- Produces:

```ts
type Db = { execSync(sql: string): void; runSync(sql: string, params: (string | number)[]): unknown; getAllSync<T>(sql: string, params: (string | number)[]): T[] };
type Scan = { id: number; text: string; scannedAt: number; kept: boolean };
createHistory(db: Db): {
  save(text: string, now: number): Scan; get(id: number): Scan | null; list(): Scan[];
  setKept(id: number, kept: boolean): void; clear(): void };
```

- `src/history/db.ts` exports `history`, the store over `openDatabaseSync('history.db')`.

- [ ] **Step 1: Write the failing tests**, over an in-memory `DatabaseSync` from `node:sqlite` wrapped as `Db`.

```ts
test('newest first', () => { h.save('a', 1); h.save('b', 2); expect(texts()).toEqual(['b', 'a']); });
test('same text moves to the top, once, and stays kept', () => {
  const a = h.save('a', 1); h.setKept(a.id, true); h.save('b', 2);
  expect(h.save('a', 3)).toEqual({ id: a.id, text: 'a', scannedAt: 3, kept: true });
  expect(texts()).toEqual(['a', 'b']); });
test('holds 200 scans, and kept ones are extra', () => {
  const first = h.save('first', 0); h.setKept(first.id, true);
  for (let i = 1; i <= 201; i++) h.save(`s${i}`, i);
  expect(h.list()).toHaveLength(201); expect(texts()).toContain('first'); expect(texts()).not.toContain('s1'); });
test('clear leaves kept scans', () => { h.setKept(h.save('a', 1).id, true); h.save('b', 2); h.clear(); expect(texts()).toEqual(['a']); });
test('quotes and diacritics survive', () => expect(h.save(`O'Brutărie "ș"`, 1).text).toBe(`O'Brutărie "ș"`));
test('missing id', () => expect(h.get(999)).toBeNull());
```

- [ ] **Step 2: Run** `npx jest src/history`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** One table, `text` unique, values always passed as parameters.
- [ ] **Step 4: Run** `npx jest src/history`. Expected: PASS.
- [ ] **Step 5: Commit** "Store scan history on the phone".

### Task 4: Choose the current code

**Files:** Create `src/scan/found.ts`, `src/scan/read.ts`. Tests: `src/scan/found.test.ts`, `src/scan/read.test.ts`.

**Interfaces:**
- Consumes: `BarcodeScanningResult` from expo-camera.
- Produces:

```ts
type Point = { x: number; y: number };
type FoundState = { current: { text: string; corners: Point[]; seenAt: number } | null; dismissed: { text: string; seenAt: number } | null };
const nothingFound: FoundState;
seen(state: FoundState, code: { text: string; corners: Point[] }, now: number): FoundState;
dismiss(state: FoundState, now: number): FoundState;
isInView(state: FoundState, now: number): boolean;       // seen within 800 ms
decodedText(result: BarcodeScanningResult): string;
nearestToCentre(results: BarcodeScanningResult[], width: number, height: number): BarcodeScanningResult | null;
```

- [ ] **Step 1: Write the failing tests.**

```ts
test('wifi code keeps its full text', () =>
  expect(decodedText(result({ data: 'Casa', raw: 'WIFI:T:WPA;S:Casa;P:x;;' }))).toBe('WIFI:T:WPA;S:Casa;P:x;;'));
test('falls back to data', () => expect(decodedText(result({ data: 'abc', raw: undefined }))).toBe('abc'));
test('Expo turns a missing raw into "null"', () => expect(decodedText(result({ data: 'abc', raw: 'null' }))).toBe('abc'));
test('nearest code in an image', () => expect(nearestToCentre([at(10, 10), at(480, 510)], 1000, 1000)).toEqual(at(480, 510)));
test('no codes', () => expect(nearestToCentre([], 10, 10)).toBeNull());

test('two codes in view do not flicker', () => {
  let s = seen(nothingFound, A, 0);
  for (let now = 100; now <= 2000; now += 100) s = seen(s, now % 200 ? B : A, now);
  expect(s.current?.text).toBe('A'); });
test('another code takes over after 800 ms', () => {
  const s = seen(nothingFound, A, 0);
  expect(seen(s, B, 799).current?.text).toBe('A'); expect(seen(s, B, 800).current?.text).toBe('B'); });
test('a closed code stays closed while still in view', () => {
  let s = dismiss(seen(nothingFound, A, 0), 100);
  s = seen(s, A, 1500); s = seen(s, A, 3000);
  expect(s.current).toBeNull(); expect(seen(s, A, 5000).current?.text).toBe('A'); });
test('a different code shows after closing one', () => expect(seen(dismiss(seen(nothingFound, A, 0), 1), B, 2).current?.text).toBe('B'));
test('an empty code is ignored', () => expect(seen(nothingFound, { text: '', corners: [] }, 0)).toEqual(nothingFound));
```

- [ ] **Step 2: Run** `npx jest src/scan`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** A closed code may return once it has gone 2,000 ms unseen. Each sighting of it restarts that wait.
- [ ] **Step 4: Run** `npx jest src/scan`. Expected: PASS.
- [ ] **Step 5: Commit** "Choose the current code without flicker".

### Task 5: Camera screen

**Files:** Create `app/_layout.tsx`, `app/index.tsx` and everything in `src/ui/`. Test: `src/screens/camera.test.tsx`, with `CameraView` mocked to capture its props.

**Interfaces:**
- Consumes: `t`, `parseCode`, `history`, and everything Task 4 produces.
- Produces: `CopyButton({ text, label? })`, showing "Copied" for 2,000 ms; `ActionButton({ icon, label, onPress })`; `Credit()`. Navigates to `/result/[id]` and `/history`.

- [ ] **Step 1: Write the failing tests.** Each fires `onBarcodeScanned` on the captured props where a scan is needed.

```ts
test('one tap copies the exact text', …)          // scan WIFI code, press "Copy" → setStringAsync called once with the full WIFI:… text, "Copied" shows, "Copy" returns after 2,000 ms
test('a found link is never opened by itself', …) // scan link → Linking.openURL not called
test('a scan is saved once while it stays in view', …) // same code reported 10 times → history.save called once
test('tapping the text opens details', …)         // press "example.com/meniu" → router.push('/result/7')
test('long text stays on one line', …)            // 2,000 characters → numberOfLines 1, Copy still on screen
test('back closes the bar', …)                    // hardware back → bar gone, handler returns true; pressed again → returns false
test('photo with a code', …)                      // picker returns a uri, scanFromURLAsync returns a code → bar shows it
test('photo without a code', …)                   // returns [] → "No QR code in this photo. Try another one."
test('unreadable photo', …)                       // rejects → "This photo can't be read. Try another one."
test('cancelled picker', …)                       // no message, bar unchanged
test('camera refused', …)                         // canAskAgain true → "Allow camera"; false → "Open settings"; "Photos" works in both
test('allowed later in settings', …)              // AppState becomes active, permission now granted → CameraView rendered
test('no version 2 controls', …)                  // no "Type", no shutter
```

- [ ] **Step 2: Run** `npx jest src/screens/camera`. Expected: FAIL.
- [ ] **Step 3: Build the screen to match `Lift-Scan`.** Camera behind everything, reading `qr` only. Light and History at the top. The outline joins the four `cornerPoints` as an SVG shape and shows only while `isInView`. The bar holds the label in Brygada 1918, "Tap for details" and a 104 by 56 Copy button. The sheet holds `point`, Photos and the credit, clear of the phone's navigation bar. Swiping the bar down also closes it. The camera pauses when another screen is on top.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** "Add the camera screen with one-tap copy".

### Task 6: Result and history screens

**Files:** Create `app/result/[id].tsx`, `app/history.tsx`. Tests: `src/screens/result.test.tsx`, `src/screens/history.test.tsx`.

**Interfaces:**
- Consumes: `history`, `parseCode`, `CopyButton`, `ActionButton`, `t`.

- [ ] **Step 1: Write the failing tests.**

```ts
test('link shows its full address and opens only on tap', …) // raw address and checkAddress visible; "Open link" → openURL(raw)
test.each([['tel:0245123456', 'Call'], ['mailto:a@b.ro', 'Write']])('%s offers %s', …)
test('wifi', …)                 // label is the network name; "Copy password" copies only the password; "Copy" copies the full text
test('open wifi', …)            // "This network has no password."; no "Copy password"
test('plain text has no open action', …)
test('nothing can open it', …)  // openURL rejects → "No app on this phone can open this."
test('share sends the exact text', …) // Share.share({ message: raw })
test('keep toggles', …)         // setKept(id, true), label "Kept"; again → false, "Keep"
test('missing scan returns to the camera', …) // get → null → router.replace('/')
test('history lists newest first and opens one', …)
test('clearing asks first', …)  // Cancel → clear not called; Clear → called, kept scans remain listed
test('empty history', …)        // "Codes you scan appear here."
```

- [ ] **Step 2: Run** `npx jest src/screens`. Expected: FAIL.
- [ ] **Step 3: Build the result screen to match `Lift-Result`,** with a pine background in place of the photo, because scans don't store pictures. Text scrolls and can be selected. Build History as a white list with the label, date and a mark for kept scans, using the same type and colours.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** "Add the result and history screens".

### Task 7: Bundle, build setup and phone check

**Files:** Create `eas.json`, `README.md`, `docs/phone-check.md`, and the icon and splash images in `assets/`.

- [ ] **Step 1: Icon and splash.** Original artwork: a white paper strip lifting off a pine square, with a celadon edge.
- [ ] **Step 2: Check** `npx expo-doctor`, then `npx expo export --platform android`. Expected: no failed checks, and a finished bundle.
- [ ] **Step 3: Write `eas.json`** with two profiles: `preview` (an APK to install directly) and `production` (an app bundle for the Play Store).
- [ ] **Step 4: Write `README.md`:** how to run the tests, build an APK with `npx eas-cli build -p android --profile preview`, or build locally with Android Studio.
- [ ] **Step 5: Write `docs/phone-check.md`,** the checks only a phone can do: the outline sits on the code; a printed, an on-screen and a dim code each scan; two codes side by side don't flicker; the light works; refusing then allowing the camera works; aeroplane mode changes nothing; the largest system font size cuts nothing off; TalkBack reads every button; Copy pastes correctly into another app.
- [ ] **Step 6: Commit** "Add build setup and phone checklist".
