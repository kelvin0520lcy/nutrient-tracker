import test from "node:test";
import assert from "node:assert/strict";
import { open } from "./fixture";
import { migrate } from "../../src/platform/database";
import { library, targets } from "../../src/platform/records";
import { dump, prepare, restore, csv } from "../../src/platform/backup";
import { type Order, type Goals, scale } from "@diary/core";
const day = "2026-12-25";
const order: Order = {
  id: "o",
  version: 1,
  title: "Breakfast",
  stall: "Corner",
  foods: [
    {
      name: "Oats",
      amount: 60,
      basis: 40,
      values: { protein: 12, energy: 160 },
    },
  ],
  purchase: { kind: "paid", date: day, cents: 550, currency: "SGD" },
};
const goal: Goals = {
  day,
  limits: { SGD: 1000 },
  targets: { energy: 2200 },
  pins: ["sodium"],
};
const command = {
  ...order,
  id: "a",
  day,
  revision: 0,
  operation: "one",
  zone: "Asia/Singapore",
  createdAt: "2026-12-25T05:00:00Z",
};
function seed() {
  const first = open();
  first.diary.save(command);
  library(first.db).save(order);
  targets(first.db).set(goal);
  return first;
}
test("Phase 1 rows survive schema upgrade, new money and stall survive edits", () => {
  const { db, diary } = open(":memory:", false);
  migrate(db, 1);
  db.execSync(
    "INSERT INTO meals VALUES('first',1,'2026-12-25','2026-12-25T05:00:00Z','UTC');INSERT INTO meal_items VALUES('first',0,'Rice',100,100);INSERT INTO nutrient_snapshots VALUES('first',0,'energy',130,130)",
  );
  migrate(db);
  const prior = diary.list(day)[0]!;
  assert.equal(prior.purchase, undefined);
  assert.equal(prior.items[0]!.scaled.energy, 130);
  diary.save({ ...command, id: prior.id, revision: 1 });
  assert.deepEqual(diary.list(day)[0]!.purchase, order.purchase);
  assert.equal(diary.list(day)[0]!.stall, "Corner");
});
test("versions, private orders and goal history stay independent of logged food", () => {
  const { db, diary } = seed(),
    lib = library(db),
    goals = targets(db);
  const revision = {
    ...order,
    version: 2,
    foods: [{ ...order.foods[0]!, amount: 20 }],
  };
  lib.save(revision);
  assert.throws(() => lib.save(revision));
  assert.equal(lib.list().length, 1);
  assert.equal(diary.list(day)[0]!.items[0]!.amount, 60);
  assert.deepEqual(goals.effective("2026-12-26"), goal);
  assert.deepEqual(goals.effective("2026-12-24").targets, {});
  lib.remove(order.id, 2);
  assert.equal(lib.list().length, 0);
  assert.deepEqual(
    diary.list(day)[0]!.items[0]!.scaled,
    scale(order.foods[0]!).scaled,
  );
});
test("backup validates in isolation, restores on a clean store, CSV distinguishes zero and gaps", () => {
  const first = seed(),
    next = open(),
    temp = open();
  const payload = dump(first.db);
  const ready = prepare(JSON.stringify(payload), temp.db);
  assert.equal(next.diary.list(day).length, 0);
  restore(next.db, ready);
  assert.deepEqual(dump(next.db), payload);
  assert.match(csv(payload), /2026-12-25,1,550/);
  assert.ok(!csv(payload).includes("Oats"));
});
test("invalid, duplicate, oversized and incompatible backups never touch live data", () => {
  const { db } = seed(),
    snapshot = dump(db);
  for (const text of [
    "{",
    " ".repeat(5000001),
    JSON.stringify({ ...snapshot, version: 2 }),
    JSON.stringify({
      ...snapshot,
      meals: [...snapshot.meals, ...snapshot.meals],
    }),
    JSON.stringify(snapshot).replace('"cents":550', '"cents":-1'),
    JSON.stringify(snapshot).replace('"protein":18', '"protein":38'),
  ]) {
    assert.throws(() => prepare(text, open().db));
    assert.deepEqual(dump(db), snapshot);
  }
});
test("interrupted replacement rolls back even after the old diary was cleared", () => {
  const { db, sqlite } = seed(),
    before = dump(db);
  sqlite.exec(
    "CREATE TRIGGER stop BEFORE INSERT ON meals BEGIN SELECT RAISE(ABORT,'stop'); END",
  );
  assert.throws(() => restore(db, before), /stop/);
  assert.deepEqual(dump(db), before);
});

test("restoring a week preserves price dates, historical goals, and 20 versioned combinations", () => {
  const { db, diary } = seed();
  const lib = library(db);
  for (let i = 1; i < 20; i++) lib.save({ ...order, id: "order-" + i });
  lib.save({ ...order, version: 2, title: "Updated breakfast" });
  for (let i = 1; i <= 6; i++)
    diary.save({
      ...command,
      id: "m" + i,
      operation: "op" + i,
      day: "2026-12-" + (25 - i),
      purchase:
        i % 2
          ? { kind: "prepaid" }
          : { kind: "paid", currency: "MYR", date: day, cents: 620 },
    });
  targets(db).set({ ...goal, day: "2026-12-20", targets: { protein: 70 } });
  const fresh = open();
  const original = dump(db);
  restore(fresh.db, prepare(JSON.stringify(original), open().db));
  assert.deepEqual(dump(fresh.db), original);
  assert.equal(library(fresh.db).list().length, 20);
  assert.equal(targets(fresh.db).effective("2026-12-21").targets.protein, 70);
  assert.equal(csv(original).trim().split("\r\n").length, 8);
});
test("barcode survives diary, saved order and archive round trip", () => {
  const { db, diary } = open();
  const foods = [{ ...order.foods[0]!, barcode: "001234567890" }];
  diary.save({ ...command, foods });
  library(db).save({ ...order, foods });
  const copy = open();
  restore(copy.db, dump(db));
  assert.equal(copy.diary.list(day)[0]!.items[0]!.barcode, "001234567890");
  assert.equal(library(copy.db).list()[0]!.foods[0]!.barcode, "001234567890");
});
test("estimated spending stays distinct across JSON and CSV exports", () => {
  const a = open(),
    b = open();
  try {
    a.diary.save({
      id: "synthetic",
      operation: "estimate",
      day,
      zone: "Asia/Singapore",
      createdAt: "2026-12-25T00:00:00.000Z",
      revision: 0,
      foods: order.foods,
      purchase: { kind: "estimated", cents: 425, currency: "SGD" },
    });
    const backup = dump(a.db);
    restore(b.db, backup);
    assert.equal(b.diary.list(day)[0]?.purchase?.kind, "estimated");
    assert.match(csv(backup), /estimated_SGD_cents/);
    assert.match(csv(backup), /2026-12-25,1,0,0,0,0,1,425,0/);
  } finally {
    a.sqlite.close();
    b.sqlite.close();
  }
});
test("local thumbnails survive repeats, never enter exports and disappear with their owners", () => {
  const { diary, db } = open(),
    photo = "/9j/AAAA";
  diary.save({ ...command, photo });
  assert.equal(diary.list(day)[0]?.photo, photo);
  assert.equal(diary.recentPhotos?.()[0]?.photo, photo);
  const lib = library(db);
  lib.save({ ...order, photo });
  assert.equal(lib.list()[0]?.photo, photo);
  assert.ok(!JSON.stringify(dump(db)).includes(photo));
  assert.throws(() =>
    diary.save({
      ...command,
      id: "bad",
      operation: "bad",
      photo: "https://remote",
    }),
  );
  assert.equal(diary.list(day).length, 1);
  diary.remove("del", command.id, 1);
  assert.deepEqual(diary.recentPhotos?.(), []);
  assert.equal(lib.list()[0]?.photo, photo);
  restore(db, dump(db));
  assert.equal(lib.list()[0]?.photo, undefined);
});
test("captions stay with local thumbnails across edits and out of JSON", () => {
  const { diary, db } = open(),
    photo = "/9j/AAAB",
    caption = "Steamed chicken rice";
  diary.save({ ...command, photo, caption });
  assert.equal(diary.recentPhotos?.()[0]?.caption, caption);
  assert.ok(!JSON.stringify(dump(db)).includes(caption));
});
test("weekly reads and ingredient lookup can omit private thumbnails", () => {
  const { db, diary } = open(),
    photo = "/9j/AAAA";
  diary.save({ ...command, photo, caption: "Oats" });
  const lib = library(db);
  lib.save({ ...order, photo });
  assert.equal(diary.list(day, false)[0]?.photo, undefined);
  assert.equal(lib.list(false)[0]?.photo, undefined);
  assert.equal(lib.list()[0]?.photo, photo);
});
