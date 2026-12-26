import { mealSchema } from "./schema";
import { type Purchase, type Nutrient, type Snapshot, keys } from "@diary/core";
import {
  type Diary,
  type Meal,
  preview,
  StaleMeal,
} from "../features/diary/model";

// Shared subset of Expo SQLite and the host SQLite adapter used in tests.
type Params = (number | string)[];
export interface Connection {
  execSync(sql: string): void;
  runSync(sql: string, ...params: Params): { changes: number };
  getFirstSync<T>(sql: string, ...params: Params): T | null;
  getAllSync<T>(sql: string, ...params: Params): T[];
}
const migrations = [
  `
 CREATE TABLE meals (
 id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 day TEXT NOT NULL, createdAt TEXT NOT NULL, zone TEXT NOT NULL);
 CREATE INDEX meals_day ON meals(day,createdAt);
 CREATE TABLE meal_items (
 meal TEXT NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
 position INTEGER NOT NULL, name TEXT NOT NULL,
 basis REAL NOT NULL CHECK(basis>0), amount REAL NOT NULL CHECK(amount>0),
 PRIMARY KEY(meal,position));
 CREATE TABLE nutrient_snapshots (
 meal TEXT NOT NULL, position INTEGER NOT NULL, nutrient TEXT NOT NULL,
 original REAL NOT NULL CHECK(original>=0), scaled REAL NOT NULL CHECK(scaled>=0),
 PRIMARY KEY(meal,position,nutrient),
 FOREIGN KEY(meal,position) REFERENCES meal_items(meal,position) ON DELETE CASCADE);
 CREATE TABLE operation_receipts (operation TEXT PRIMARY KEY NOT NULL);
`,
  `
ALTER TABLE meals ADD COLUMN details TEXT NOT NULL DEFAULT '{}';
ALTER TABLE meal_items ADD COLUMN provenance TEXT NOT NULL DEFAULT '{}';
CREATE TABLE saved_orders (
 id TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0), payload TEXT NOT NULL,
 PRIMARY KEY (id,version));
CREATE TABLE goals (day TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
`,
  `-- Version 3 guards older clients from the estimated purchase kind in details JSON.
SELECT 1;`,
  `CREATE TABLE meal_photos(meal TEXT PRIMARY KEY REFERENCES meals(id) ON DELETE CASCADE, jpeg TEXT NOT NULL);
CREATE TABLE order_photos(id TEXT PRIMARY KEY, version INTEGER NOT NULL, jpeg TEXT NOT NULL, FOREIGN KEY(id,version) REFERENCES saved_orders(id,version) ON DELETE CASCADE);`,
  `ALTER TABLE meal_photos ADD COLUMN caption TEXT;`,
];

// One keyed connection owns every statement. Never yield inside the transaction.
export function transaction(db: Connection, write: () => void) {
  db.execSync("BEGIN EXCLUSIVE");
  try {
    write();
    db.execSync("COMMIT");
  } catch (error) {
    db.execSync("ROLLBACK");
    throw error;
  }
}
export function migrate(db: Connection, target = migrations.length) {
  db.execSync("PRAGMA foreign_keys=ON");
  const version = db.getFirstSync<{ user_version: number }>(
    "PRAGMA user_version",
  )!.user_version;
  if (version > target) throw new Error("Newer diary format");
  if (version === target) return;
  transaction(db, () => {
    for (let i = version; i < target; i++) {
      db.execSync(migrations[i]!);
      db.execSync("PRAGMA user_version=" + (i + 1));
    }
  });
}

interface Row extends Omit<Meal, "items"> {
  details: string;
  provenance: string;
  position: number;
  name: string;
  basis: number;
  amount: number;
  nutrient: Nutrient;
  original: number;
  scaled: number;
}
export function checkPhoto(photo: string) {
  if (photo.length > 130000 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo))
    throw Error("Invalid thumbnail");
}
export function list(
  db: Connection,
  day: string,
  photos = true,
  only?: string,
) {
  const rows = db.getAllSync<Row>(
    `SELECT m.*,i.position,i.provenance,i.name,i.basis,i.amount,n.nutrient,n.original,n.scaled
 FROM meals m JOIN meal_items i ON m.id=i.meal
 JOIN nutrient_snapshots n ON n.meal=m.id AND n.position=i.position
 WHERE m.day=? ${only ? "AND m.id=?" : ""} ORDER BY m.createdAt DESC,m.id,i.position`,
    day,
    ...(only ? [only] : []),
  );
  const meals = new Map<string, Meal>();
  for (const row of rows) {
    const {
      id,
      revision,
      day,
      createdAt,
      zone,
      position,
      name,
      basis,
      amount,
      nutrient,
      original,
      scaled,
    } = row;
    let meal = meals.get(id);
    if (!meal) {
      meal = {
        id,
        revision,
        day,
        createdAt,
        zone,
        ...(JSON.parse(row.details) as Pick<Meal, "stall" | "purchase">),
        items: [],
      };
      meals.set(id, meal);
    }
    const item: Snapshot = meal.items[position] ?? {
      name,
      basis,
      amount,
      ...JSON.parse(row.provenance),
      values: {},
      scaled: {},
    };
    item.values[nutrient] = original;
    item.scaled[nutrient] = scaled;
    meal.items[position] = item;
  }
  if (photos && meals.size) {
    const images = db.getAllSync<{
      meal: string;
      jpeg: string;
      caption: string | null;
    }>(
      `SELECT p.meal,p.jpeg,p.caption FROM meal_photos p JOIN meals m ON m.id=p.meal WHERE m.day=? ${only ? "AND p.meal=?" : ""}`,
      day,
      ...(only ? [only] : []),
    );
    for (const row of images) {
      const meal = meals.get(row.meal);
      if (!meal) continue;
      meal.photo = row.jpeg;
      if (row.caption) meal.caption = row.caption;
    }
  }
  return [...meals.values()];
}

export function repository(db: Connection): Diary {
  function once(operation: string, write: () => void) {
    transaction(db, () => {
      if (
        db.runSync(
          "INSERT OR IGNORE INTO operation_receipts VALUES (?)",
          operation,
        ).changes
      )
        write();
    });
  }
  return {
    list: (day, photos = true) => list(db, day, photos),
    recentPhotos: () =>
      db
        .getAllSync<{ id: string; day: string }>(
          `SELECT m.id,m.day FROM meals m JOIN meal_photos p ON p.meal=m.id ORDER BY m.createdAt DESC,m.id LIMIT 24`,
        )
        .flatMap((row) => list(db, row.day, true, row.id))
        .filter((m, i, all) => all.findIndex((a) => a.photo === m.photo) === i)
        .slice(0, 12),
    save({
      operation,
      id,
      revision,
      day,
      createdAt,
      zone,
      foods,
      purchase,
      stall,
      photo,
      caption,
    }) {
      once(operation, () => {
        const items = preview(day, foods);
        mealSchema.parse({
          id,
          revision: revision + 1,
          day,
          zone,
          createdAt,
          items,
          purchase,
          stall,
        });
        if (revision === 0) {
          db.runSync(
            "INSERT INTO meals(id,revision,day,createdAt,zone) VALUES (?,1,?,?,?)",
            id,
            day,
            createdAt,
            zone,
          );
        } else {
          if (
            !db.runSync(
              "UPDATE meals SET revision=revision+1,day=? WHERE id=? AND revision=?",
              day,
              id,
              revision,
            ).changes
          )
            throw new StaleMeal();
          db.runSync("DELETE FROM meal_items WHERE meal=?", id);
        }
        writeDetails(db, id, items, purchase, stall);
        db.runSync("DELETE FROM meal_photos WHERE meal=?", id);
        if (photo) {
          checkPhoto(photo);
          db.runSync(
            "INSERT INTO meal_photos(meal,jpeg,caption) VALUES (?,?,?)",
            id,
            photo,
            caption?.trim().slice(0, 100) ?? "",
          );
        }
      });
    },
    remove(operation, id, revision) {
      once(operation, () => {
        if (
          !db.runSync(
            "DELETE FROM meals WHERE id=? AND revision=?",
            id,
            revision,
          ).changes
        )
          throw new StaleMeal();
      });
    },
  };
}

export function writeDetails(
  db: Connection,
  id: string,
  items: Snapshot[],
  purchase?: Purchase,
  stall?: string,
) {
  db.runSync(
    "UPDATE meals SET details=? WHERE id=?",
    JSON.stringify({ purchase, stall }),
    id,
  );
  items.forEach((item, index) => {
    db.runSync(
      "INSERT INTO meal_items(meal,position,name,basis,amount,provenance) VALUES (?,?,?,?,?,?)",
      id,
      index,
      item.name,
      item.basis,
      item.amount,
      JSON.stringify({
        barcode: item.barcode,
        source: item.source,
        batch: item.batch,
      }),
    );
    for (const key of keys) {
      if (item.values[key] !== undefined)
        db.runSync(
          "INSERT INTO nutrient_snapshots(meal,position,nutrient,original,scaled) VALUES (?,?,?,?,?)",
          id,
          index,
          key,
          item.values[key],
          item.scaled[key]!,
        );
    }
  });
}
