import test from "node:test";
import assert from "node:assert/strict";
import { synthetic } from "./dry.mjs";
import { validate, report } from "./manifest.mjs";
test("enforce split size, case uniqueness and family isolation", () => {
  validate(synthetic);
  assert.throws(() => validate(synthetic.slice(1)), /Expected/);
  assert.throws(() => validate([...synthetic, synthetic[0]]), /duplicate/);
  const leak = structuredClone(synthetic);
  leak[12].family = leak[0].family;
  assert.throws(() => validate(leak), /crosses/);
});
test("failed attempts count and no observations remain unknown", () => {
  assert.equal(report([{ usable: true }, { usable: false }]).coverage, 0.5);
  assert.equal(report([]).coverage, null);
});
