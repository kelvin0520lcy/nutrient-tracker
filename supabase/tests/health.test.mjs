import assert from "node:assert/strict";
import test from "node:test";
import { health } from "../functions/plate-health/health.ts";

const env = {
  SUPABASE_URL: "https://test.invalid",
  SUPABASE_PUBLISHABLE_KEYS: '{"default":"public-test"}',
};
const get = new Request("https://example.invalid/?user_id=ignored", {
  headers: { Authorization: "Bearer ignored" },
});
test("readiness uses the configured RPC and never forwards caller credentials", async () => {
  let call;
  const response = await health(get, env, async (url, options) => {
    call = { url, options };
    return Response.json(1);
  });
  assert.equal(call.url, "https://test.invalid/rest/v1/rpc/plate_version");
  assert.deepEqual(call.options.headers, { apikey: "public-test" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", version: 1 });
  assert.equal(response.headers.get("cache-control"), "no-store");
});
test("missing configuration, errors and schema mismatches fail closed without details", async () => {
  for (const [config, fetcher] of [
    [{}, async () => Response.json(1)],
    [env, async () => Response.json(2)],
    [env, async () => new Response("internal details", { status: 500 })],
    [
      env,
      async () => {
        throw new Error("internal details");
      },
    ],
    [env, async () => new Response("invalid")],
  ]) {
    const response = await health(get, config, fetcher);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: "unavailable" });
  }
});
test("writes are rejected before connecting", async () => {
  const response = await health(new Request(get.url, { method: "POST" }), {});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET");
});
