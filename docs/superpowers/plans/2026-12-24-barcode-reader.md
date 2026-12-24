# Barcode reader: addition to version 1

**Goal:** read the 12 common barcode types as well as QR codes, and give the exact content, nothing more.
**Spec:** the "Barcodes" paragraph in the design doc. Making barcodes belongs to version 2.

1. `src/codes/types.ts`: the list of types; `readType(value: string | number): CodeType | null`, because photos report ML Kit's number and the live camera reports a name; `typeName`; `isStriped`.
2. `src/scan/found.ts`: a code carries its type. A striped code needs two matching reads in a row, within 800 ms, before it becomes current. QR and other 2D codes correct their own errors, so one read is enough.
3. `src/history/store.ts`: `save(text, type, now)`. A `type` column is added to a history made by an earlier build, whose scans are all QR codes.
4. Screens: camera and photos read every type; result and history name the type; "No code in this photo" replaces "No QR code in this photo".

**Review focus:** a misread between two good reads; the same number as a QR code and as a barcode; a photo's numeric type; an old history; a barcode closed while still in view.
