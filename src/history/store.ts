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

const TABLE = `CREATE TABLE scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  scannedAt INTEGER NOT NULL,
  kept INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'qr',
  UNIQUE (text, type)
)`;

/** Makes the table, or rebuilds one from an earlier build, which held each text only once. */
function prepare(db: Db) {
  const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(scans)', []);
  if (columns.length === 0) return db.execSync(TABLE);
  const [{ sql }] = db.getAllSync<{ sql: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'scans'",
    []
  );
  if (sql.includes('UNIQUE (text, type)')) return;
  // The very first build read only QR codes and had no type column.
  const type = columns.some(({ name }) => name === 'type') ? 'type' : "'qr'";
  db.execSync(`BEGIN;
    ALTER TABLE scans RENAME TO earlier_scans;
    ${TABLE};
    INSERT INTO scans (id, text, scannedAt, kept, type)
      SELECT id, text, scannedAt, kept, ${type} FROM earlier_scans;
    DROP TABLE earlier_scans;
    COMMIT;`);
}

export function createHistory(db: Db) {
  prepare(db);

  return {
    /** Scanning the same code again moves it to the top instead of adding a copy. */
    save(text: string, type: CodeType, now: number): Scan {
      db.runSync(
        `INSERT INTO scans (text, type, scannedAt) VALUES (?, ?, ?)
         ON CONFLICT (text, type) DO UPDATE SET scannedAt = excluded.scannedAt`,
        [text, type, now]
      );
      db.runSync(
        `DELETE FROM scans WHERE kept = 0 AND id NOT IN (
           SELECT id FROM scans WHERE kept = 0 ORDER BY scannedAt DESC, id DESC LIMIT ?
         )`,
        [LIMIT]
      );
      return this.find(text, type)!;
    },
    get(id: number): Scan | null {
      const row = db.getAllSync<Row>(`SELECT ${COLUMNS} FROM scans WHERE id = ?`, [id])[0];
      return row ? toScan(row) : null;
    },
    find(text: string, type: CodeType): Scan | null {
      const row = db.getAllSync<Row>(`SELECT ${COLUMNS} FROM scans WHERE text = ? AND type = ?`, [
        text,
        type,
      ])[0];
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
