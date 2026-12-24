import { DatabaseSync } from 'node:sqlite';

import { createHistory, type Db } from './store';

function memoryDb(): Db {
  const db = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, params) => db.prepare(sql).run(...params),
    getAllSync: <T>(sql: string, params: (string | number)[]) =>
      db.prepare(sql).all(...params).map((row) => ({ ...row })) as T[],
  };
}

let h: ReturnType<typeof createHistory>;
const texts = () => h.list().map((scan) => scan.text);
beforeEach(() => {
  h = createHistory(memoryDb());
});

test('newest first', () => {
  h.save('a', 1);
  h.save('b', 2);
  expect(texts()).toEqual(['b', 'a']);
});
test('same text moves to the top, once, and stays kept', () => {
  const a = h.save('a', 1);
  h.setKept(a.id, true);
  h.save('b', 2);
  expect(h.save('a', 3)).toEqual({ id: a.id, text: 'a', scannedAt: 3, kept: true });
  expect(texts()).toEqual(['a', 'b']);
});
test('holds 200 scans, and kept ones are extra', () => {
  const first = h.save('first', 0);
  h.setKept(first.id, true);
  for (let i = 1; i <= 201; i++) h.save(`s${i}`, i);
  expect(h.list()).toHaveLength(201);
  expect(texts()).toContain('first');
  expect(texts()).not.toContain('s1');
});
test('clear leaves kept scans', () => {
  h.setKept(h.save('a', 1).id, true);
  h.save('b', 2);
  h.clear();
  expect(texts()).toEqual(['a']);
});
test('a scan can stop being kept', () => {
  const { id } = h.save('a', 1);
  h.setKept(id, true);
  h.setKept(id, false);
  expect(h.get(id)?.kept).toBe(false);
});
test('quotes and diacritics survive', () =>
  expect(h.save(`O'Brutărie "ș"`, 1).text).toBe(`O'Brutărie "ș"`));
test('missing id', () => expect(h.get(999)).toBeNull());
test('history survives the app restarting', () => {
  const db = memoryDb();
  createHistory(db).save('a', 1);
  expect(createHistory(db).list()).toHaveLength(1);
});
