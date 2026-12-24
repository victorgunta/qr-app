# QR app

An Android app that reads QR codes and barcodes with the camera or from a saved image, and copies the exact text in one tap. It also turns typed text, or text in a photo, into a QR code, Code 128 or EAN-13. Everything stays on the phone.

- Design: `docs/superpowers/specs/2026-12-24-qr-app-design.md`
- Build plans: `docs/superpowers/plans`
- Checks to do on a real phone: `docs/phone-check.md`

## Try it on your phone

You need Node 22 and the Expo Go app for SDK 58 from the Play Store.

```bash
npm install
npm start
```

Scan the code in the terminal with Expo Go. The phone and computer must be on the same Wi-Fi network. Expo Go shows its own name and icon, and **it can't read text from photos**: that part needs the installable app below. Everything else works.

## Make an app you can install

Expo builds it in the cloud. You need a free Expo account.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npm run build:apk
```

The last command ends with a link to an APK. Open it on the phone to install.

To build on your own computer instead, install Android Studio, then run `npx expo run:android --variant release`.

For the Play Store: `npx eas-cli@latest build --platform android --profile production`.

## Tests

```bash
npm test
npm run typecheck
```

## Before the first Play Store release

- Choose the app name (`expo.name` in `app.json`).
- Confirm the app ID, `ro.dotdesignmedia.qr` (`expo.android.package`). It can't be changed afterwards.

## Where things are

| Folder | What it does |
| --- | --- |
| `src/app` | The screens: camera, result, history, text, finished code |
| `src/codes` | Names the type of code, and works out whether it holds a link, phone, email, Wi-Fi or text |
| `src/scan` | Chooses the current code and reads its exact text |
| `src/read` | Reads the text in a photo |
| `src/make` | Checks the text, draws the code as a picture, saves and shares it |
| `src/history` | Saves scans on the phone |
| `src/ui` | Buttons, the bar and the outline |
| `src/strings.ts` | All text, in English and Romanian |
