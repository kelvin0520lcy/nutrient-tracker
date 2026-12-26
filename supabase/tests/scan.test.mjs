import test from "node:test";
import assert from "node:assert/strict";
import jpeg from "jpeg-js";
import { example, cleanJpeg } from "../../packages/contracts/src/index.ts";
import { handle } from "../functions/scan/gateway.ts";
const image = Buffer.from(
  cleanJpeg(jpeg.encode({ width: 8, height: 8, data: Buffer.alloc(256) }).data),
).toString("base64");
const body = { version: 1, mode: "plate", id: crypto.randomUUID(), image };
const config = {
  url: "https://test.invalid",
  key: "server",
  publicKey: "public",
  token: "fixture",
  model: "mock-2026-01-01",
  inRate: 1,
  outRate: 2,
  maxInput: 5000,
};
const user = crypto.randomUUID();
function fixture({
  permit = "reserved",
  denied = false,
  refusal = false,
  bad = false,
  unreadable = false,
  empty = false,
  partial = false,
} = {}) {
  const calls = [];
  async function send(url, init) {
    const payload = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, payload });
    if (url.endsWith("/user"))
      return Response.json({ id: user }, { status: denied ? 401 : 200 });
    if (url.endsWith("/reserve_scan")) return Response.json(permit);
    if (url.endsWith("/settle_scan")) return Response.json(true);
    if (url.endsWith("/responses"))
      return Response.json({
        status: partial ? "incomplete" : "completed",
        model: config.model,
        usage: { input_tokens: 12, output_tokens: 7 },
        output: [
          {
            type: "message",
            content: [
              {
                type: refusal ? "refusal" : "output_text",
                text: JSON.stringify(
                  unreadable
                    ? { result: null }
                    : bad
                      ? {}
                      : {
                          dish: "Chicken rice",
                          portion: "One bowl",
                          observation: empty ? "table" : "rice and chicken",
                          items: empty
                            ? []
                            : example("plate").items.map((item) => ({
                                ...item,
                                carbsPer100: 28,
                                fatPer100: 0.2,
                                sodiumMgPer100: 210,
                                fibrePer100: 1.5,
                                sugarPer100: 0,
                                saturatedFatPer100: 0.1,
                              })),
                        },
                ),
              },
            ],
          },
        ],
      });
    throw Error("unexpected request");
  }
  return { calls, send };
}
const post = (data = body, auth = true) =>
  new Request("https://local.invalid", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(auth ? { authorization: "Bearer user" } : {}),
    },
    body: JSON.stringify(data),
  });
test("one call, verified identity, conservative cost, no storage, structured output", async () => {
  const { calls, send } = fixture();
  const response = await handle(post(), config, send);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), example("plate"));
  assert.equal(calls.length, 4);
  assert.equal(calls[1].payload.actor, user);
  assert.equal(calls[2].payload.store, false);
  assert.equal(calls[2].payload.text.format.strict, true);
  assert.equal(calls[3].payload.cost, 26);
  assert.ok(!JSON.stringify(calls[1]).includes(image));
});
test("kill switch, guests, invalid metadata, invalid requests and races never call provider", async () => {
  const { send, calls } = fixture();
  assert.equal((await handle(post(), null, send)).status, 503);
  assert.equal((await handle(post(body, false), config, send)).status, 401);
  for (const data of [
    { ...body, campaign: "x" },
    { ...body, image: "/9j/2Q==" },
    { ...body, image: "A".repeat(1400000) },
    { ...body, image: "https://example.com" },
    {
      ...body,
      image: jpeg
        .encode({ width: 2, height: 2, data: Buffer.alloc(16) })
        .data.toString("base64"),
    },
  ]) {
    assert.equal((await handle(post(data), config, send)).status, 400);
  }
  assert.equal(calls.filter((c) => c.url.endsWith("responses")).length, 0);
  for (const opts of [
    { denied: true },
    { permit: "duplicate" },
    { permit: "denied" },
    { permit: "daily" },
    { permit: "budget" },
    { permit: "disabled" },
  ]) {
    const f = fixture(opts);
    assert.ok(!(await handle(post(), config, f.send)).ok);
    assert.equal(f.calls.filter((c) => c.url.endsWith("responses")).length, 0);
  }
});
test("refusals and invalid results settle usage but never return unchecked data", async () => {
  for (const opts of [{ refusal: true }, { bad: true }, { partial: true }]) {
    const f = fixture(opts);
    const r = await handle(post(), config, f.send);
    assert.equal(r.status, 502);
    assert.equal(f.calls.length, 4);
    assert.deepEqual(await r.json(), { error: "unavailable" });
  }
});
test("ambiguous provider failure holds reservation without retry", async () => {
  const f = fixture();
  let attempts = 0;
  const response = await handle(post(), config, async (url, options) => {
    if (url.endsWith("/responses")) {
      attempts++;
      throw Error("transport");
    }
    return f.send(url, options);
  });
  assert.equal(response.status, 502);
  assert.equal(attempts, 1);
  assert.equal(f.calls.length, 2);
});

test("a plate requests visible evidence and estimated amounts without a nullable whole meal", async () => {
  const f = fixture();
  await handle(post(), config, f.send);
  const payload = f.calls[2].payload;
  const schema = payload.text.format.schema;
  assert.deepEqual(schema.required, [
    "observation",
    "dish",
    "portion",
    "items",
  ]);
  assert.equal(schema.properties.items.minItems, 0);
  assert.ok(schema.properties.items.items.required.includes("grams"));
  assert.doesNotMatch(payload.instructions, /null result/i);
  assert.match(payload.instructions, /low confidence/i);
  assert.equal(
    payload.input[0].content.find((c) => c.type === "input_image").image_url,
    "data:image/jpeg;base64," + image,
  );
});
test("no food and illegible labels settle once and return actionable status, not a gateway failure", async () => {
  for (const mode of ["plate", "label"]) {
    const f = fixture({ empty: true, unreadable: mode === "label" });
    const r = await handle(post({ ...body, mode }), config, f.send);
    assert.equal(r.status, 422);
    assert.deepEqual(await r.json(), { error: "unavailable" });
    assert.equal(f.calls.length, 4);
    assert.equal(f.calls[3].payload.cost, 26);
  }
});

test("only clients requesting details receive dish, portion and additional nutrients", async () => {
  const f = fixture();
  const req = post();
  req.headers.set("x-plate-details", "1");
  const r = await handle(req, config, f.send);
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.equal(result.dish, "Chicken rice");
  assert.equal(result.portion, "One bowl");
  assert.equal(result.items[0].carbsPer100, 28);
  assert.equal(result.observation, undefined);
});
test("extended nutrients are gated so previous APKs still accept the same plate", async () => {
  for (const level of ["1", "2"]) {
    const f = fixture(),
      req = post();
    req.headers.set("x-plate-details", level);
    const r = await handle(req, config, f.send);
    assert.equal(r.status, 200);
    const item = (await r.json()).items[0];
    assert.equal(item.sodiumMgPer100, level === "2" ? 210 : undefined);
    assert.equal(item.fibrePer100, level === "2" ? 1.5 : undefined);
    assert.equal(item.sugarPer100, level === "2" ? 0 : undefined);
    assert.equal(item.saturatedFatPer100, level === "2" ? 0.1 : undefined);
  }
});
