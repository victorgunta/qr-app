import type { CodeType } from '../codes/types';

/** The part of expo-sqlite the store needs, so tests can use Node's own SQLite. */
export type Db = {
  execSync(sql: string): void;
  runSync(sql: string, params: (string | number)[]): unknown;
  getAllSync<T>(sql: string, params: (string | number)[]): T[];
};

export type Scan = { id: number; text: string; type: CodeType; scannedAt: number; kept: boolean };

type Row = Omit<Scan, 'kept'> & { kept: number };

const LIMIT = 200;
const COLUMNS = 'id, text, type, scannedAt, kept';

const toScan = (row: Row): Scan => ({ ...row, kept: row.kept === 1 });

export function createHistory(db: Db) {
  db.execSync(
    `CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL UNIQUE,
      scannedAt INTEGER NOT NULL,
      kept INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL DEFAULT 'qr'
    )`
  );
  // The first build read only QR codes and had no type column.
  const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(scans)', []);
  if (!columns.some(({ name }) => name === 'type')) {
    db.execSync("ALTER TABLE scans ADD COLUMN type TEXT NOT NULL DEFAULT 'qr'");
  }

  return {
    /** Scanning the same text again moves it to the top instead of adding a copy. */
    save(text: string, type: CodeType, now: number): Scan {
      db.runSync(
        `INSERT INTO scans (text, type, scannedAt) VALUES (?, ?, ?)
         ON CONFLICT (text) DO UPDATE SET type = excluded.type, scannedAt = excluded.scannedAt`,
        [text, type, now]
      );
      db.runSync(
        `DELETE FROM scans WHERE kept = 0 AND id NOT IN (
           SELECT id FROM scans WHERE kept = 0 ORDER BY scannedAt DESC, id DESC LIMIT ?
         )`,
        [LIMIT]
      );
      return toScan(db.getAllSync<Row>(`SELECT ${COLUMNS} FROM scans WHERE text = ?`, [text])[0]);
    },
    get(id: number): Scan | null {
      const row = db.getAllSync<Row>(`SELECT ${COLUMNS} FROM scans WHERE id = ?`, [id])[0];
      return row ? toScan(row) : null;
    },
    find(text: string): Scan | null {
      const row = db.getAllSync<Row>(`SELECT ${COLUMNS} FROM scans WHERE text = ?`, [text])[0];
      return row ? toScan(row) : null;
    },
    list(): Scan[] {
      return db
        .getAllSync<Row>(`SELECT ${COLUMNS} FROM scans ORDER BY scannedAt DESC, id DESC`, [])
        .map(toScan);
    },
    setKept(id: number, kept: boolean): void {
      db.runSync('UPDATE scans SET kept = ? WHERE id = ?', [kept ? 1 : 0, id]);
    },
    clear(): void {
      db.runSync('DELETE FROM scans WHERE kept = 0', []);
    },
  };
}
