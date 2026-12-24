import { DatabaseSync } from 'node:sqlite';

import type { Db } from '../history/store';

/** A real SQLite database in memory, for tests. */
export function memoryDb(): Db {
  const db = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, params) => db.prepare(sql).run(...params),
    getAllSync: <T>(sql: string, params: (string | number)[]) =>
      db
        .prepare(sql)
        .all(...params)
        .map((row) => ({ ...row })) as T[],
  };
}
