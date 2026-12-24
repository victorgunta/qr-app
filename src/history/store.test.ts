import { memoryDb } from '../testing/memoryDb';
import { createHistory } from './store';

let h: ReturnType<typeof createHistory>;
const texts = () => h.list().map((scan) => scan.text);
beforeEach(() => {
  h = createHistory(memoryDb());
});

test('newest first', () => {
  h.save('a', 'qr', 1);
  h.save('b', 'qr', 2);
  expect(texts()).toEqual(['b', 'a']);
});
test('same text moves to the top, once, and stays kept', () => {
  const a = h.save('a', 'qr', 1);
  h.setKept(a.id, true);
  h.save('b', 'qr', 2);
  expect(h.save('a', 'qr', 3)).toEqual({
    id: a.id,
    text: 'a',
    type: 'qr',
    scannedAt: 3,
    kept: true,
  });
  expect(texts()).toEqual(['a', 'b']);
});
test('holds 200 scans, and kept ones are extra', () => {
  const first = h.save('first', 'qr', 0);
  h.setKept(first.id, true);
  for (let i = 1; i <= 201; i++) h.save(`s${i}`, 'qr', i);
  expect(h.list()).toHaveLength(201);
  expect(texts()).toContain('first');
  expect(texts()).not.toContain('s1');
});
test('clear leaves kept scans', () => {
  h.setKept(h.save('a', 'qr', 1).id, true);
  h.save('b', 'qr', 2);
  h.clear();
  expect(texts()).toEqual(['a']);
});
test('a scan can stop being kept', () => {
  const { id } = h.save('a', 'qr', 1);
  h.setKept(id, true);
  h.setKept(id, false);
  expect(h.get(id)?.kept).toBe(false);
});
test('quotes and diacritics survive', () =>
  expect(h.save(`O'Brutărie "ș"`, 'qr', 1).text).toBe(`O'Brutărie "ș"`));
test('finds a scan by its text', () => {
  h.save('a', 'qr', 1);
  expect(h.find('a', 'qr')?.scannedAt).toBe(1);
  expect(h.find('b', 'qr')).toBeNull();
});
test('missing id', () => expect(h.get(999)).toBeNull());
test('history survives the app restarting', () => {
  const db = memoryDb();
  createHistory(db).save('a', 'qr', 1);
  expect(createHistory(db).list()).toHaveLength(1);
});
test('remembers the type', () => {
  const { id } = h.save('5941234567899', 'ean13', 1);
  expect(h.get(id)?.type).toBe('ean13');
  expect(h.list()[0].type).toBe('ean13');
});
test('the same text as another type is its own entry', () => {
  const ean = h.save('5941234567899', 'ean13', 1);
  h.setKept(ean.id, true);
  h.save('5941234567899', 'qr', 2);
  expect(h.list()).toMatchObject([
    { type: 'qr', kept: false },
    { type: 'ean13', kept: true },
  ]);
  expect(h.find('5941234567899', 'ean13')?.id).toBe(ean.id);
  expect(h.find('5941234567899', 'code128')).toBeNull();
});
test('history from the build that kept one entry per text is upgraded', () => {
  const db = memoryDb();
  db.execSync(`CREATE TABLE scans (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL UNIQUE,
    scannedAt INTEGER NOT NULL, kept INTEGER NOT NULL DEFAULT 0, type TEXT NOT NULL DEFAULT 'qr')`);
  db.runSync('INSERT INTO scans (id, text, scannedAt, kept, type) VALUES (?, ?, ?, ?, ?)', [
    7,
    'x',
    5,
    1,
    'ean8',
  ]);
  const upgraded = createHistory(db);
  expect(upgraded.list()).toEqual([{ id: 7, text: 'x', type: 'ean8', scannedAt: 5, kept: true }]);
  upgraded.save('x', 'qr', 6);
  expect(createHistory(db).list()).toHaveLength(2);
});
test('history from an earlier build keeps its scans, as QR codes', () => {
  const db = memoryDb();
  db.execSync(`CREATE TABLE scans (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL UNIQUE,
    scannedAt INTEGER NOT NULL, kept INTEGER NOT NULL DEFAULT 0)`);
  db.runSync('INSERT INTO scans (text, scannedAt, kept) VALUES (?, ?, ?)', ['old', 1, 1]);
  const upgraded = createHistory(db);
  expect(upgraded.list()).toEqual([{ id: 1, text: 'old', type: 'qr', scannedAt: 1, kept: true }]);
  expect(createHistory(db).save('new', 'ean8', 2).type).toBe('ean8');
});
