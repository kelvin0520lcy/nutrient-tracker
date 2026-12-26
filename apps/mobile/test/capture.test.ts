import test from "node:test";
import assert from "node:assert/strict";
import { example } from "@diary/contracts";
import { suggestions, timedScan } from "../src/features/capture/model";
test("personal matches take priority and printed zero stays known", () => {
  const food = {
    name: "White rice",
    basis: 100,
    amount: 70,
    values: { energy: 123 },
  };
  const rows = suggestions(example("plate"), [food]);
  assert.equal(rows[0]!.food.values.energy, 123);
  assert.equal(rows[0]!.food.amount, 180);
  assert.equal(food.amount, 70);
  assert.equal(rows[1]!.food.source?.license, "CC0");
  const label = suggestions(example("label"), [])[0]!.food;
  assert.equal(label.values.sodium, 0);
  assert.equal(label.values.sugar, undefined);
});
test("cancel before send and ignore a late response even if adapter ignores abort", async () => {
  const cancel = new AbortController();
  let called = false;
  const pending = timedScan(
    async () => {
      called = true;
      return example("plate");
    },
    "plate",
    "",
    cancel,
  );
  cancel.abort();
  await assert.rejects(pending);
  assert.equal(called, false);
  const controller = new AbortController();
  await assert.rejects(
    timedScan(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve(example("plate")), 20),
        ),
      "plate",
      "",
      controller,
      2,
    ),
  );
  assert.equal(controller.signal.aborted, true);
});
test("unlisted dishes use editable model estimates without claiming catalogue provenance", () => {
  const result = example("plate");
  if (result.mode !== "plate") throw Error();
  result.items = [
    {
      ...result.items[0]!,
      name: "Tempeh sambal bowl",
      grams: 250,
      kcalPer100: 175,
      proteinPer100: 9,
    },
  ];
  const item = suggestions(result, [])[0]!;
  assert.equal(item.food.source, undefined);
  assert.equal(item.food.amount, 250);
  assert.equal(item.food.values.energy, 175);
  assert.equal(item.food.values.protein, 9);
});
