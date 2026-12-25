import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";

test("fresh database exposes only the version to mobile roles", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('00000000-0000-4000-8000-000000000001');
  `);
  await db.exec(
    await readFile(
      new URL("../migrations/20261225113449_plate_access.sql", import.meta.url),
      "utf8",
    ),
  );
  await db.exec(
    "insert into plate_private.scan_access(user_id) select id from auth.users",
  );
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    assert.deepEqual(
      (await db.query("select public.plate_version() as version")).rows,
      [{ version: 1 }],
    );
    for (const sql of [
      "select * from plate_private.scan_access",
      "delete from plate_private.scan_access",
      "insert into plate_private.scan_access default values",
    ]) {
      await assert.rejects(db.exec(sql), { code: "42501" });
    }
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  const count = async () =>
    (await db.query("select count(*)::int as n from plate_private.scan_access"))
      .rows[0].n;
  assert.equal(await count(), 1);
  await db.exec("reset role; delete from auth.users");
  assert.equal(await count(), 0);
});
