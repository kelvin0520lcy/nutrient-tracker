import { Client } from "pg";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// Disposable, empty test cluster only. All data is synthetic.
const host = process.env.PGHOST;
assert.ok(host === "127.0.0.1" || host?.startsWith("/"), "Set a local PGHOST");
const clients = Array.from(
  { length: 3 },
  () => new Client({ host, database: "postgres" }),
);
const [admin, a, b] = clients;
try {
  await Promise.all(clients.map((c) => c.connect()));
  await admin.query(
    "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);",
  );
  for (const file of [
    "20261225113449_plate_access",
    "20261226010851_scan_ledger",
    "20261226063905_pilot_daily_limit",
  ])
    await admin.query(
      await readFile(
        new URL("../migrations/" + file + ".sql", import.meta.url),
        "utf8",
      ),
    );
  await admin.query(
    "update plate_private.scan_policy set enabled=true,model='fixture',bound=100000; insert into auth.users values(gen_random_uuid()),(gen_random_uuid()); insert into plate_private.scan_access(user_id) select id from auth.users",
  );
  const [one, two] = (await admin.query("select id from auth.users")).rows.map(
    (r) => r.id,
  );
  for (const c of [a, b]) await c.query("set role service_role");
  const claim = async (client, user, id = randomUUID()) =>
    (
      await client.query(
        "select public.reserve_scan($1,$2,'fixture',100000) as result",
        [user, id],
      )
    ).rows[0].result;
  const ticket = randomUUID();
  assert.deepEqual(
    (await Promise.all([claim(a, one, ticket), claim(b, one, ticket)])).sort(),
    ["duplicate", "reserved"],
  );
  for (let n = 1; n < 29; n++) assert.equal(await claim(a, one), "reserved");
  assert.deepEqual((await Promise.all([claim(a, one), claim(b, one)])).sort(), [
    "daily",
    "reserved",
  ]);
  await admin.query("update plate_private.scan_months set committed=4900000");
  assert.deepEqual((await Promise.all([claim(a, two), claim(b, two)])).sort(), [
    "budget",
    "reserved",
  ]);
  console.log("Passed simultaneous duplicate, daily and monthly reservations");
} finally {
  await Promise.all(clients.map((c) => c.end()));
}
