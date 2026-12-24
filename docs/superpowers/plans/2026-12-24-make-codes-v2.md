# Making codes (version 2) Implementation Plan

> **For agentic workers:** built inline with superpowers:executing-plans, test first, one commit per task.

**Goal:** Turn typed text, or text picked from a photo, into a QR code, Code 128 or EAN-13 that can be shared, saved and kept.

**Architecture:** Plain TypeScript decides what can be encoded and draws the finished image itself as a black and white PNG. The picture on screen is that same file, so tests can decode exactly what people will share. Two new screens use it: `/text` and `/code`.

**Tech Stack:** `qrcode` (its core encoder), `jsbarcode`, `fflate`, `rn-mlkit-ocr` with only the Latin model bundled, expo-file-system, expo-sharing, expo-media-library. Tests decode with `@zxing/library` and `pngjs`.

**Spec:** `docs/superpowers/specs/2026-12-24-qr-app-design.md`, "Version 2" and "Rules and limits". Look: the `Lift-Scan`, `Lift-Pick` and `Lift-Code` screens.

## Changes from the design

- **Text reader:** `rn-mlkit-ocr` instead of `@react-native-ml-kit/text-recognition`, which always bundles five scripts and would add tens of megabytes. It stays behind one function.
- **QR drawing:** our own PNG instead of `react-native-qrcode-svg`, so the shared file can be tested without a phone.
- **Reopening a kept code:** the result screen gets a "Code" action for QR, Code 128 and EAN-13. Without it, Keep would save only the text.
- **Links, emails and phone numbers:** a switch offers a QR code that opens, writes or calls. On for links and emails, off for phone numbers, because a stock number can look like one.

## Global Constraints

- Everything runs on the phone. No server and no download.
- Codes are black on white with the full quiet margin, and carry no credit or logo.
- QR: UTF-8, medium error correction, warn over 300 characters, block over 2,331 bytes.
- Code 128: printable ASCII, one line, warn over 25 characters, block over 80.
- EAN-13: 12 digits gain the check digit; 13 with a wrong one are refused, naming the right digit. Spaces and hyphens are ignored.
- New permissions: only `WRITE_EXTERNAL_STORAGE` up to Android 12, asked for when saving. Never read the gallery.

## Review Focus

1. Text edited by hand, then another line tapped: the edits survive.
2. Diacritics and emoji in a QR code come back exactly.
3. An EAN-13 with spaces, or with a wrong check digit.
4. A photo with no text, or a reader that fails: the person can still type.
5. Saving refused or failing: the app says so and never claims "Saved".

## Tasks

- [ ] **1. Encode.** `src/make/encode.ts`: `check(kind, text): { problem: Problem | null; warning: Warning | null; text: string }`, `encode(kind, text): Encoded`. `src/make/suggest.ts`: `suggest(text): { action, encoded, on } | null`.
- [ ] **2. Draw.** `src/make/draw.ts`: `draw(encoded): Bitmap`. `src/make/png.ts`: `toPng(bitmap): Uint8Array`. Captions under barcodes come from a small built-in font. Every kind is decoded back from the PNG bytes.
- [ ] **3. Text from a photo.** `src/read/lines.ts`: ordering and `toggleLine(text, line)`. `src/read/readText.ts`: the only file that knows the reader library.
- [ ] **4. Text screen** `/text`, with or without a photo.
- [ ] **5. Code screen** `/code`: share, save, keep, edit. "Code" on the result screen.
- [ ] **6. Camera sheet:** shutter, Photos, Type. A photo without a code goes on to its text.
- [ ] **7. Permissions, bundle, README, phone checks.** Then one independent review.
