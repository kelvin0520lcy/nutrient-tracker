import { DatabaseSync } from "node:sqlite";
import {
  migrate,
  repository,
  type Connection,
} from "../../src/platform/database";
export function open(path = ":memory:", bootstrap = true) {
  const sqlite = new DatabaseSync(path);
  const db: Connection = {
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...values) => ({
      changes: Number(sqlite.prepare(sql).run(...values).changes),
    }),
    getFirstSync: <T>(sql: string, ...values: (string | number)[]) =>
      (sqlite.prepare(sql).get(...values) as T) ?? null,
    getAllSync: <T>(sql: string, ...values: (string | number)[]) =>
      sqlite.prepare(sql).all(...values) as T[],
  };
  if (bootstrap) migrate(db);
  return { sqlite, db, diary: repository(db) };
}
