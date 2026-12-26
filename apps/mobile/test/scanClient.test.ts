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
test("a restart refreshes once, rotates the secure token and sign out invalidates scanners", async () => {
  let saved = "",
    calls = 0;
  const vault = {
    read: () => saved,
    write: (value: string) => {
      saved = value;
    },
  };
  const client = () =>
    scanClient(
      "sb_publishable_test",
      () => crypto.randomUUID(),
      async (url, init) => {
        calls++;
        if (String(url).includes("grant_type=password"))
          return Response.json({
            access_token: "first",
            refresh_token: "one",
            expires_in: 3600,
          });
        if (String(url).includes("grant_type=refresh_token")) {
          assert.equal(JSON.parse(String(init?.body)).refresh_token, "one");
          return Response.json({
            access_token: "second",
            refresh_token: "two",
            expires_in: 3600,
          });
        }
        assert.equal(
          new Headers(init?.headers).get("Authorization"),
          "Bearer second",
        );
        return Response.json(example("plate"));
      },
      vault,
    )!;
  const signal = new AbortController().signal;
  await client()("test@example.invalid", "synthetic", signal);
  assert.equal(saved, "one");
  const session = client(),
    scan = session.resume!()!;
  await scan("plate", "AAAA", signal);
  await scan("plate", "AAAA", signal);
  assert.equal(calls, 4);
  assert.equal(saved, "two");
  session.signOut!();
  assert.equal(saved, "");
  assert.equal(client().resume!(), undefined);
  await assert.rejects(scan("plate", "AAAA", signal));
  assert.equal(calls, 4);
});
test("offline refresh keeps the session but a revoked refresh removes it without uploading", async () => {
  let saved = "existing",
    offline = true;
  const client = scanClient(
    "sb_publishable_test",
    () => crypto.randomUUID(),
    async (url) => {
      assert.match(String(url), /grant_type=refresh_token/);
      if (offline) throw Error("offline");
      return new Response(null, { status: 400 });
    },
    {
      read: () => saved,
      write: (v) => {
        saved = v;
      },
    },
  )!;
  const scan = client.resume!()!;
  await assert.rejects(scan("plate", "AAAA", new AbortController().signal));
  assert.equal(saved, "existing");
  offline = false;
  await assert.rejects(scan("plate", "AAAA", new AbortController().signal));
  assert.equal(saved, "");
});
test("after quota denial another shot stays local for the same Singapore day", async () => {
  let sent = 0;
  const client = scanClient(
    "sb_publishable_test",
    () => crypto.randomUUID(),
    async (url) => {
      if (String(url).includes("/token"))
        return Response.json({ access_token: "session" });
      sent++;
      return new Response(null, { status: 429 });
    },
  )!;
  const signal = new AbortController().signal;
  const scan = await client("me@example.invalid", "synthetic", signal);
  for (let n = 0; n < 2; n++)
    await assert.rejects(scan("plate", "AAAA", signal), /limit reached/);
  assert.equal(sent, 1);
});
test("unreadable photos, timeouts and upstream failures have distinct guidance", async () => {
  for (const [status, message] of [
    [422, /identify food/],
    [502, /service/],
    [504, /timed out/],
    [400, /photo format/],
  ] as const) {
    const client = scanClient(
      "sb_publishable_test",
      () => crypto.randomUUID(),
      async (url) =>
        String(url).includes("/token")
          ? Response.json({ access_token: "session" })
          : new Response(null, { status }),
    )!;
    const signal = new AbortController().signal;
    const scan = await client("test@example.invalid", "synthetic", signal);
    await assert.rejects(scan("plate", "AAAA", signal), message);
  }
});
