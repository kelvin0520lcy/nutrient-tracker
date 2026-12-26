import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const user = randomUUID(),
  other = randomUUID(),
  guest = randomUUID();
test("ledger isolates users, reserves once, limits days, campaigns and months and purges metadata", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "create role anon; create role authenticated; create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key)",
  );
  for (const file of [
    "20261225113449_plate_access",
    "20261226010851_scan_ledger",
    "20261226063905_pilot_daily_limit",
  ])
    await db.exec(
      await readFile(
        new URL("../migrations/" + file + ".sql", import.meta.url),
        "utf8",
      ),
    );
  for (const id of [user, other]) {
    await db.query("insert into auth.users values($1)", [id]);
    await db.query(
      "insert into plate_private.scan_access(user_id) values($1)",
      [id],
    );
  }
  const claim = async (owner, id = randomUUID(), campaign = null) =>
    (
      await db.query(
        "select public.reserve_scan($1,$2,'fixture',100000,$3) as result",
        [owner, id, campaign],
      )
    ).rows[0].result;
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    await assert.rejects(claim(user), { code: "42501" });
    await assert.rejects(db.exec("select * from plate_private.scan_requests"), {
      code: "42501",
    });
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  assert.equal(await claim(user), "disabled");
  await db.exec(
    "reset role;update plate_private.scan_policy set enabled=true,model='fixture',bound=100000; set role service_role",
  );
  assert.equal(await claim(guest), "denied");
  const id = randomUUID();
  assert.equal(await claim(user, id), "reserved");
  assert.equal(await claim(user, id), "duplicate");
  assert.equal(await claim(other, id), "reserved");
  const settle = async () =>
    (
      await db.query("select public.settle_scan($1,$2,100,20,30) as done", [
        user,
        id,
      ])
    ).rows[0].done;
  assert.equal(await settle(), true);
  assert.equal(await settle(), false);
  for (let i = 1; i < 30; i++) assert.equal(await claim(user), "reserved");
  assert.equal(await claim(user), "daily");
  const campaign = randomUUID();
  assert.equal(await claim(user, randomUUID(), campaign), "campaign");
  await db.query("reset role");
  await db.query(
    "insert into plate_private.campaigns(id,used) values($1,199)",
    [campaign],
  );
  await db.exec("set role service_role");
  assert.equal(await claim(user, randomUUID(), campaign), "reserved");
  assert.equal(await claim(user, randomUUID(), campaign), "campaign");
  await db.exec(
    "reset role; update plate_private.scan_months set committed=4950000;set role service_role",
  );
  assert.equal(await claim(other), "budget");
  await db.exec(
    "reset role; update plate_private.scan_requests set created_at=now()-interval '31 days';select plate_private.purge_scans()",
  );
  assert.equal(
    (await db.query("select * from plate_private.scan_requests")).rows.length,
    0,
  );
  assert.equal(
    (await db.query("select committed from plate_private.scan_months")).rows[0]
      .committed,
    4950000,
  );
});
