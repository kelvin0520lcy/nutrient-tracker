import { keys, totals, spending, type Goals, type Order } from "@diary/core";
import type { Meal } from "../features/diary/model";
import {
  repository,
  type Connection,
  transaction,
  writeDetails,
} from "./database";
import { orders, targets } from "./records";
import { backupSchema } from "./schema";

export type Backup = {
  version: 1;
  meals: Meal[];
  orders: Order[];
  goals: Goals[];
  receipts: string[];
};
export const maxBytes = 5000000;
export function dump(db: Connection): Backup {
  const diary = repository(db);
  const days = db.getAllSync<{ day: string }>(
    "SELECT DISTINCT day FROM meals ORDER BY day",
  );
  return {
    version: 1,
    meals: days.flatMap((row) => diary.list(row.day)),
    orders: orders(db),
    goals: targets(db).history(),
    receipts: db
      .getAllSync<{ operation: string }>(
        "SELECT operation FROM operation_receipts ORDER BY operation",
      )
      .map((r) => r.operation),
  };
}
function verify(db: Connection) {
  if (
    db.getFirstSync("PRAGMA foreign_key_check") ||
    db.getFirstSync<{ quick_check: string }>("PRAGMA quick_check")
      ?.quick_check !== "ok"
  )
    throw Error("Invalid database");
}
// SQLite's rollback journal keeps the previous contents until the complete read-back passes.
function canonical(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
export function restore(db: Connection, backup: Backup) {
  transaction(db, () => {
    db.execSync(
      "DELETE FROM meals;DELETE FROM saved_orders;DELETE FROM goals;DELETE FROM operation_receipts;",
    );
    for (const m of backup.meals) {
      db.runSync(
        "INSERT INTO meals(id,revision,day,createdAt,zone) VALUES (?,?,?,?,?)",
        m.id,
        m.revision,
        m.day,
        m.createdAt,
        m.zone,
      );
      writeDetails(db, m.id, m.items, m.purchase, m.stall);
    }
    const revisions = new Map<string, number>();
    for (const o of backup.orders) {
      if ((revisions.get(o.id) ?? 0) + 1 !== o.version)
        throw Error("Missing order revision");
      revisions.set(o.id, o.version);
      db.runSync(
        "INSERT INTO saved_orders VALUES (?,?,?)",
        o.id,
        o.version,
        JSON.stringify(o),
      );
    }
    for (const g of backup.goals)
      db.runSync("INSERT INTO goals VALUES (?,?)", g.day, JSON.stringify(g));
    for (const operation of backup.receipts)
      db.runSync("INSERT INTO operation_receipts VALUES (?)", operation);
    verify(db);
    const result = dump(db);
    if (
      canonical(backupSchema.parse(result)) !==
      canonical(backupSchema.parse(backup))
    )
      throw Error("Restore verification failed");
  });
}
export function prepare(text: string, scratch: Connection): Backup {
  if (
    text.length > maxBytes ||
    new TextEncoder().encode(text).length > maxBytes
  )
    throw Error("File too large");
  const backup = backupSchema.parse(JSON.parse(text));
  restore(scratch, backup);
  return backup;
}
export function csv(backup: Backup) {
  const days = new Map<string, Meal[]>();
  for (const m of backup.meals) {
    const row = days.get(m.day) ?? [];
    row.push(m);
    days.set(m.day, row);
  }
  const header = [
    "date",
    "meals",
    "SGD_cents",
    "MYR_cents",
    "unknown_prices",
    "prepaid",
    "items",
    "estimated_SGD_cents",
    "estimated_MYR_cents",
    ...keys.flatMap((k) => [k, k + "_known_items"]),
  ];
  const rows = [...days].map(([day, meals]) => {
    const items = meals.flatMap((m) => m.items),
      n = totals(items),
      cash = spending(meals.map((m) => m.purchase));
    return [
      day,
      meals.length,
      cash.SGD - cash.estimated.SGD,
      cash.MYR - cash.estimated.MYR,
      cash.missing,
      cash.prepaid,
      items.length,
      cash.estimated.SGD,
      cash.estimated.MYR,
      ...keys.flatMap((k) => [n[k].value ?? "", n[k].known]),
    ];
  });
  return [header, ...rows].map((row) => row.join(",")).join("\r\n") + "\r\n";
}
