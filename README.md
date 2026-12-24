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

## Build an app you can install

### On your computer

You need Node 22, JDK 17 and Android Studio. In Android Studio's SDK Manager, install Android SDK Platform 37.0, a version of Build-Tools and Platform-Tools. Set `JAVA_HOME` to the JDK and `ANDROID_HOME` to the SDK folder, and put the SDK's `platform-tools` folder on your `PATH`.

```bash
npm install
npm run build:local
```

The APK is `android/app/build/outputs/apk/release/app-release.apk`. Copy it to the phone and open it, or connect the phone by USB with USB debugging on and run `npm run install:apk`.

| Command | What it does |
| --- | --- |
| `npm run build:local` | Builds the APK |
| `npm run install:apk` | Installs that APK on the connected phone |
| `npm run android:release` | Builds and installs in one step |
| `npm run android` | Installs a development version that reloads as you edit the code |

The `android` folder is generated and not in git. If a build misbehaves, delete it and build again. On Windows, keep the project in a short path such as `C:\dev\qr-app`, because long paths can break the build.

These APKs are signed with a test key, so they are for your own phones, not the Play Store.

### In the cloud

Expo builds it. You need a free Expo account.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npm run build:apk
```

The last command ends with a link to an APK. Android won't install a cloud build over a local one, because their keys differ: uninstall the app first, which also deletes its History.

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
