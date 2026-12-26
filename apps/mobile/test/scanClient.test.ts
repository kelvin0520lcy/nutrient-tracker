import test from "node:test";
import assert from "node:assert/strict";
import { example } from "@diary/contracts";
import { scanClient } from "../src/platform/scanClient";
test("optional session separates login from uploads and uses fresh IDs", async () => {
  let i = 0;
  const calls: { url: string; body: string }[] = [];
  const login = scanClient(
    "sb_publishable_test",
    () => crypto.randomUUID(),
    async (url, init) => {
      calls.push({ url: String(url), body: String(init?.body) });
      if (String(url).includes("auth/v1/token"))
        return Response.json({ access_token: "session" });
      if (++i === 3) return Response.json(example("label"));
      return Response.json(example("plate"));
    },
  );
  const signal = new AbortController().signal;
  const scan = await login!("a@b.c", "test-only", signal);
  assert.equal(calls.length, 1);
  for (let n = 0; n < 2; n++) await scan("plate", "AAAA", signal);
  assert.notEqual(JSON.parse(calls[1]!.body).id, JSON.parse(calls[2]!.body).id);
  assert.ok(!calls[1]!.body.includes("test-only"));
  await assert.rejects(scan("plate", "AAAA", signal));
  assert.equal(
    scanClient(undefined, () => ""),
    undefined,
  );
});
