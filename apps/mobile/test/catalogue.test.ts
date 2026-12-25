import test from "node:test";
import assert from "node:assert/strict";
import foods from "../src/features/catalogue/usda.json";
import { approved, search } from "../src/features/catalogue/model";
import { scale } from "@diary/core";
test("all 100 reviewed USDA records carry identifiers, usable amounts and source data", () => {
  assert.equal(new Set(foods.map((f) => f.source.id)).size, 100);
  for (const f of foods) {
    assert.ok(approved(f));
    assert.deepEqual(scale(f).scaled, f.values);
  }
  const rice = search("WHITE rice")[0]!;
  assert.equal(rice.source?.id, "168878");
  assert.equal(approved({ ...rice, source: undefined }), false);
  assert.equal(approved({ ...rice, values: { energy: 999 } }), false);
  assert.equal(
    approved({ ...rice, source: { ...rice.source!, license: "private" } }),
    false,
  );
});
