import type { Goals, Order } from "@diary/core";
import type { Library, Targets } from "../book";
import { type Connection, transaction, checkPhoto } from "./database";
import { goalSchema, orderSchema } from "./schema";
function unpack<T>(row: { payload: string }): T {
  return JSON.parse(row.payload);
}
export function orders(db: Connection): Order[] {
  return db
    .getAllSync<{ payload: string }>(
      "SELECT payload FROM saved_orders ORDER BY id,version",
    )
    .map(unpack<Order>);
}
export function library(db: Connection): Library {
  function current(id: string) {
    return db.getFirstSync<{ v: number }>(
      "SELECT coalesce(max(version),0) v FROM saved_orders WHERE id=?",
      id,
    )!.v;
  }
  return {
    list: (includePhotos = true) =>
      db
        .getAllSync<{ payload: string; jpeg?: string | null }>(
          `SELECT s.payload ${includePhotos ? ",p.jpeg" : ""} FROM saved_orders s
        JOIN (SELECT id,max(version) version FROM saved_orders GROUP BY id) USING(id,version)
        ${includePhotos ? "LEFT JOIN order_photos p ON p.id=s.id AND p.version=s.version" : ""}
        ORDER BY s.rowid DESC`,
        )
        .map((row) => {
          const o = unpack<Order>(row);
          return row.jpeg ? { ...o, photo: row.jpeg } : o;
        }),
    save(value) {
      const { photo, ...data } = value;
      const order = orderSchema.parse(data);
      transaction(db, () => {
        if (current(order.id) !== order.version - 1)
          throw Error("Saved meal changed. Reopen it to try again.");
        db.runSync(
          "INSERT INTO saved_orders VALUES (?,?,?)",
          order.id,
          order.version,
          JSON.stringify(order),
        );
        db.runSync("DELETE FROM order_photos WHERE id=?", order.id);
        if (photo) {
          checkPhoto(photo);
          db.runSync(
            "INSERT INTO order_photos VALUES(?,?,?)",
            order.id,
            order.version,
            photo,
          );
        }
      });
    },
    remove(id, version) {
      transaction(db, () => {
        if (current(id) !== version) throw Error("Saved meal changed.");
        db.runSync("DELETE FROM saved_orders WHERE id=?", id);
      });
    },
  };
}
export function targets(db: Connection): Targets {
  return {
    effective(day) {
      const row = db.getFirstSync<{ payload: string }>(
        "SELECT payload FROM goals WHERE day<=? ORDER BY day DESC LIMIT 1",
        day,
      );
      return row
        ? unpack<Goals>(row)
        : { day, targets: {}, limits: {}, pins: ["sodium"] };
    },
    set(input) {
      const goal = goalSchema.parse(input);
      db.runSync(
        "INSERT INTO goals VALUES (?,?) ON CONFLICT(day) DO UPDATE SET payload=excluded.payload",
        goal.day,
        JSON.stringify(goal),
      );
    },
    history: () =>
      db
        .getAllSync<{ payload: string }>(
          "SELECT payload FROM goals ORDER BY day DESC",
        )
        .map(unpack<Goals>),
  };
}
