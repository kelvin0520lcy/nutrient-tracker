import assert from "node:assert/strict";

const endpoint =
  "https://quvnezsmmuzcgswteott.supabase.co/functions/v1/plate-health";
const jwt = process.env.PLATE_TEST_ANON_JWT;
assert.ok(jwt, "Missing PLATE_TEST_ANON_JWT");
async function probe(method, authorized, expected) {
  const response = await fetch(endpoint, {
    method,
    headers: authorized ? { Authorization: "Bearer " + jwt } : {},
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  console.log(
    method,
    authorized ? "project JWT" : "without JWT",
    response.status,
  );
  assert.equal(response.status, expected);
  if (expected === 200)
    assert.deepEqual(await response.json(), { status: "ok", version: 1 });
}
await probe("GET", false, 401);
await probe("GET", true, 200);
await probe("POST", true, 405);
