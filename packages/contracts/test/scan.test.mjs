import test from "node:test";
import assert from "node:assert/strict";
import { parseResult, example, request, cleanJpeg } from "../src/index.ts";
test("plate and label cannot swap units or claim food IDs", () => {
  for (const mode of ["plate", "label"]) {
    const value = example(mode);
    assert.deepEqual(parseResult(mode, value), value);
    assert.throws(() => parseResult(mode, { ...value, id: "trusted" }));
    assert.throws(() => parseResult(mode, { ...value, unit: "oz" }));
    assert.throws(() =>
      parseResult(mode, example(mode === "plate" ? "label" : "plate")),
    );
  }
  assert.throws(() => parseResult("plate", { ...example("plate"), items: [] }));
  assert.throws(() => parseResult("label", { ...example("label"), basis: 0 }));
});
test("reject URLs, malformed and oversized photos", () => {
  const fields = {
    version: 1,
    mode: "plate",
    id: "dfe55ae0-7509-41bd-ac65-273faacaf2ca",
  };
  for (const image of ["https://example.org", "*", "A".repeat(1333337)])
    assert.throws(() => request.parse({ ...fields, image }));
  for (const data of [[], [255, 216, 255, 217], [255, 216, 255, 225, 0, 80]])
    assert.throws(() => cleanJpeg(Uint8Array.from(data)));
});
test("strip APP and comments, reject large dimensions and appended data", () => {
  const body = [
    255, 192, 0, 11, 8, 0, 25, 0, 25, 1, 1, 17, 0, 255, 218, 0, 8, 1, 1, 0, 0,
    63, 0, 18, 255, 217,
  ];
  const photo = Uint8Array.from([
    255,
    216,
    255,
    225,
    0,
    5,
    65,
    66,
    67,
    255,
    254,
    0,
    3,
    50,
    ...body,
  ]);
  assert.deepEqual([...cleanJpeg(photo)], [255, 216, ...body]);
  assert.throws(() => cleanJpeg(Uint8Array.from([...photo, 0])));
  body[5] = 5;
  assert.throws(() => cleanJpeg(Uint8Array.from([255, 216, ...body])));
});
