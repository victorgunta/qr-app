# QR app design

Dec 24, 2026 · @Victor Gunta

## What it is

An Android app that reads QR codes and barcodes, copies what they say in one tap, and later turns typed text or text in a photo into a new QR code or barcode. A barcode gives only what is encoded in it, with no product lookup. It works offline, with no account, no ads and no server.

The look is direction C, Lift, on the [design canvas](https://claude.ai/artifact/Fm9KFba2bfJaX4rejyha9Y#artboard-Lift-Scan): a full-screen camera, one white sheet, and picked text that lifts off the photo.

The app fails if it opens a link by itself, loses text without saying so, or makes a code that doesn’t scan.

## Version 1: the scanner

- **Scan:** the app opens on the camera and finds codes by itself. A found code is outlined, and its text appears in a bar below it.
- **One-tap copy:** Copy in that bar puts the exact decoded text on the clipboard, and the button shows “Copied” for two seconds. The bar stays until another code is found or the person closes it.
- **Details:** tapping the text opens the result screen, with Copy, Share, Keep and, for links, Open link.
- **Saved images:** Photos reads a code from a picture already on the phone.
- **History:** the last 200 scans are stored on the phone. Keep protects a scan from being cleared, and “Clear history” removes the rest.
- **Credit:** “crafted by dotdesignmedia.ro” sits at the bottom of the camera sheet and opens `https://dotdesignmedia.ro` in the browser.

**Barcodes** are read the same way as QR codes: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, ITF, Codabar, Data Matrix, PDF417 and Aztec. The result screen and History name the type. In the live camera, a striped barcode is shown only after two matching reads, because these are easier to misread.

The shutter and Type buttons on the canvas belong to version 2, so version 1 leaves them out and the sheet says “Point at a code”.

## Version 2: text to QR code or barcode

1. The person takes a photo with the shutter, picks one from Photos, or taps Type and skips to step 4.
2. The app finds the lines of text in the photo, all on the phone.
3. They tap the lines they want. Picked lines lift off the photo.
4. They correct the text in an editable box. Copy beside it takes the text without making a code.
5. They choose QR code, Code 128 or EAN-13. Make the code shows the finished code, with Share, Save image, Edit text and Keep.

Codes are read automatically, but text is read only after the shutter is pressed. That keeps the two from being confused.

- **EAN-13** takes 12 digits and adds the check digit, or takes all 13 and refuses a wrong one.
- **Code 128** takes letters, digits and symbols without diacritics. For text with diacritics, the app explains this and suggests a QR code. It warns above 25 characters, because the barcode gets too wide to scan.
- **Library:** JsBarcode, which works offline.
- **Links, emails and phone numbers:** a switch decides whether the QR code acts on them when scanned or holds plain text. It starts on when the text is clearly one of these.
- **Code** on the result screen shows a scanned code again as a clean image, when the app can make that type.
- **A photo with both a code and text** offers “Use the text in the photo” above the found code.

## Rules and limits

| Situation | What the app does |
| --- | --- |
| Link found | Shows the full address and never opens it automatically. Only `http` and `https` links get Open link. |
| Phone number or email | Offers Call or Write instead of Open link |
| Wi-Fi code | Shows the network name, with a separate Copy password |
| Anything else | Shown as plain text |
| Several codes in view | Live camera: stays on the first one found, outlines it, and switches once it has been out of view for 0.8 seconds. Saved images: uses the one nearest the centre. |
| Camera permission refused | Explains why it’s needed, links to the phone’s settings, and keeps Photos working |
| No code or no text in the image | A photo without a code opens the text screen. If it has no text either, the app says so and you can type it. |
| Text over 300 characters | Warns that the code will be hard to scan |
| Text too long for a code (about 2,300 bytes) | Blocks Make the code and says how much to cut |

Saved codes are always dark on white with a clear margin, so they print and scan well. They carry no credit or logo. History is left out of Android’s cloud backup.

Not included: iPhone release, logos or colours inside codes, batch scanning, automatic copying, and hosting photos online.

## Approaches

React Native with Expo was chosen because it uses familiar JavaScript and leaves iPhone open for later.

| Approach | Gains | Costs | Decision |
| --- | --- | --- | --- |
| React Native + Expo | JavaScript, iPhone possible later | Larger app, regular Expo upgrades | Chosen |
| Kotlin | Smallest app, fewest dependencies | New language, Android only | Not chosen |
| NativePHP | Stays in Laravel | Relies on several young plugins | Not chosen |

## How it is built

- **Language:** TypeScript, on the current stable Expo version.
- **Scanning:** Expo’s camera package, for both live codes and saved images.
- **Reading text:** Google’s ML Kit, through `rn-mlkit-ocr`. It sits behind one function so it can be swapped.
- **Making codes:** `qrcode` with medium error correction, and JsBarcode. The app draws the PNG picture itself.
- **Storage:** a small SQLite database on the phone.
- **Testing:** every generated code is read back and compared with its text. A development build on a real Android phone is needed, because Expo Go can’t run the text reader.

Folder structure, navigation and animation details are left to the builder.

## Still needed

- [ ] **App name.** It appears under the icon and in the Play Store. “QR app” is a working title.
- [ ] **App ID.** The proposal is `ro.dotdesignmedia.qr`. It can’t be changed after the first Play Store release.
- [ ] **Languages.** The proposal is Romanian and English, following the phone’s setting.
- [ ] **Test photos.** 10 to 15 real ones, such as signs, business cards and labels, before version 2 starts. If more than 3 in 15 need heavy correction, the text reader is reconsidered.
